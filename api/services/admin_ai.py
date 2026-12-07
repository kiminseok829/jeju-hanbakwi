"""관리자 AI 에게 시키기 (/bike/admin/ai/plan · /apply). 자세한 약속은 docs/api.md "관리자 AI 에게 시키기".

왜 "제안 → 미리보기 → 적용" 두 번에 나눴나:
  AI 는 "정리해 줘" 를 "지워도 된다" 로 알아들을 수도 있습니다. 그래서 AI 답은 DB 에 바로 넣지 않고
  바꿀 것 목록으로만 돌려주고, 관리자가 고른 것만 apply 에서 반영합니다.

AI 답은 믿지 않습니다. check() 가 하나씩 검사합니다:
  - 준비물: 추가·고치기·지우기. 새 번호는 서버가 정함.
  - 쉼터: 글 칸(SPOT_FIELDS)만 고치기. 추가·지우기·이름·좌표·사진은 AI 에게 맡기지 않음 (지어낼 수 있어서).
  - 값은 관리자 화면과 같은 검사(schemas.PackingIn · BikeSpotIn)를 지나야 함.
apply 도 화면이 보낸 값을 믿지 않고 같은 check() 를 다시 지납니다.
"""

import json

from pydantic import ValidationError

from schemas import BikeSpotIn, PackingIn
from services import gemini

PACKING_FIELDS = ("category", "icon", "name", "why", "surprise")
SPOT_FIELDS = ("kind", "detour", "stay_min", "description", "rider_tip")
TABLES = {"packing": "bike_packing", "spots": "bike_spots"}
MAX_SPOTS = 15     # AI 에게 보낼 쉼터 수 (말 속에 이름이 나온 곳만. 231곳을 다 보내면 토큰이 많이 들어서)
MAX_CHANGES = 30
MAX_HISTORY = 8    # 이어 말하기: AI 에게 보낼 앞 대화 수 (일정 짜기 bike_plan_ai 와 같음)
MAX_TEXT = 500

SYSTEM_PROMPT = """너는 제주 자전거 일주 안내 사이트의 자료 관리 도우미다. 관리자의 말을 듣고 바꿀 것을 JSON 으로 제안한다.
입력: 관리자의 말, 지금 준비물 목록(id·분류·아이콘·이름·이유·의외), 말에 나온 쉼터(id·이름·분류·길에서 떨어진 정도·쉬는 시간·설명·라이더 한마디).
할 수 있는 것:
- 준비물(table "packing"): add(새로 추가, id 없이), update(id 와 바꿀 칸만), delete(id).
  칸: category(분류), icon(이모지 하나), name(이름), why(챙길 이유 한 문장), surprise(의외로 놓치기 쉬우면 true).
  분류는 지금 있는 분류를 먼저 쓰고, 꼭 필요할 때만 새 분류를 만든다. 이미 있는 물건은 다시 추가하지 않는다.
- 쉼터(table "spots"): update 만. 칸: kind, detour, stay_min(분), description(소개 1~2문장), rider_tip(라이더 한마디).
  쉼터 추가·삭제, 이름·좌표·사진은 하지 않는다.
- 목록에 있는 사실만 다듬고, 영업시간·가격처럼 모르는 것은 지어내지 않는다. 광고처럼 쓰지 않는다.
- 관리자가 시키지 않은 것은 바꾸지 않는다. 할 수 없는 요청이면 changes 를 비우고 reply 에 까닭을 쓴다.
- 이어 말하기: "지금 초안" 의 항목은 말하지 않아도 그대로 남는다. 새 말에 필요한 것만 답한다.
  - 초안 항목을 고치려면: 같은 항목을 고쳐서 changes 에 넣는다 (준비물 추가는 같은 name, 고치기·지우기는 같은 table·id).
  - 초안 항목을 빼려면: drop 에 그 항목의 초안 번호(예: "초안2")를 넣는다. 이름을 바꾸는 추가도 옛 항목을 drop 하고 새로 넣는다.
  - 바꾸지 않을 초안 항목은 changes 에 다시 쓰지 않는다.
반드시 JSON 한 개로만 답한다:
{"reply": "관리자에게 하는 답 한두 문장", "summary": "초안 전체가 무엇을 바꾸는지 한두 문장", "drop": ["초안2"],
 "changes": [{"op": "add|update|delete", "table": "packing|spots", "id": "...", "fields": {...}, "reason": "까닭 한 문장"}]}"""


def mentioned_spots(spots: list[dict], message: str) -> list[dict]:
    """말 속에 이름(빈칸 무시)이나 id 가 나온 쉼터만, 최대 MAX_SPOTS 곳."""
    flat = message.replace(" ", "")
    return [s for s in spots if s["name"].replace(" ", "") in flat or s["id"] in message][:MAX_SPOTS]


def _packing_line(p: dict) -> str:
    return f"{p['id']} [{p['category']}] {p.get('icon', '')} {p['name']} — {p.get('why', '')}{' (의외)' if p.get('surprise') else ''}"


def _spot_line(s: dict) -> str:
    return (f"{s['id']} {s['name']}[{s['kind']}] {s['detour']}, 약 {s['stay_min']}분 — "
            f"설명: {s.get('description', '')} / 한마디: {s.get('rider_tip', '')}")


def _valid(model, row: dict) -> str | None:
    """화면에서 고칠 때와 같은 검사. 틀리면 까닭(첫 칸 이름), 맞으면 None."""
    try:
        model(**row)
        return None
    except ValidationError as e:
        return str(e.errors()[0]["loc"][0])


def check(ch: dict, packing: dict, spots: dict, next_id: list[int]) -> tuple[dict | None, str | None]:
    """제안 하나 검사 → (미리보기 한 줄, None) 또는 (None, 뺀 까닭).
    packing·spots: {id: 지금 줄}. next_id: [새 준비물 번호] (추가할 때마다 1씩 늘림, 함께 쓰려고 list).
    ch 는 {op, table, id, after(또는 AI 의 fields), reason}."""
    op, table = ch.get("op"), ch.get("table")
    fields = ch.get("after") if ch.get("after") is not None else ch.get("fields")
    fields = fields if isinstance(fields, dict) else {}
    reason = str(ch.get("reason") or "")[:200]
    if table not in TABLES or op not in ("add", "update", "delete"):
        return None, f"할 수 없는 일이라 뺐어요 ({table} {op})"
    allowed = PACKING_FIELDS if table == "packing" else SPOT_FIELDS
    fields = {k: v for k, v in fields.items() if k in allowed}  # 맡기지 않은 칸(이름·좌표 등)은 버림

    if table == "spots" and op != "update":
        return None, "쉼터는 AI 로 추가·삭제하지 않아요 (글 고치기만)"

    if op == "add":
        if any(p["name"].replace(" ", "") == str(fields.get("name", "")).replace(" ", "") for p in packing.values()):
            return None, f"'{fields.get('name')}' 은(는) 이미 준비물에 있어요"
        new_id = int(ch["id"]) if str(ch.get("id", "")).isdigit() and ch.get("after") is not None else next_id[0]
        if new_id in packing:
            return None, f"준비물 번호 {new_id} 가 이미 있어 뺐어요"
        row = {"surprise": False, "icon": "", "why": "", **fields, "id": new_id}
        if (bad := _valid(PackingIn, row)) is not None:
            return None, f"'{fields.get('name', '')}' 추가: {bad} 값이 맞지 않아요"
        next_id[0] = max(next_id[0], new_id + 1)
        packing[new_id] = row  # 같은 답 안에서 두 번 추가하지 않게
        return {"op": "add", "table": table, "id": new_id, "before": None,
                "after": PackingIn(**row).model_dump(), "reason": reason, "name": row["name"]}, None

    rows = packing if table == "packing" else spots
    key = int(ch["id"]) if table == "packing" and str(ch.get("id", "")).isdigit() else str(ch.get("id", ""))
    old = rows.get(key)
    if old is None:
        return None, f"없는 {'준비물' if table == 'packing' else '쉼터'} {key} 라 뺐어요"
    label = old["name"]
    if op == "delete":
        rows.pop(key)
        return {"op": "delete", "table": table, "id": key, "before": {k: old.get(k) for k in allowed},
                "after": None, "reason": reason, "name": label}, None

    changed = {k: v for k, v in fields.items() if old.get(k) != v}
    if not changed:
        return None, f"'{label}' 은(는) 바뀐 것이 없어 뺐어요"
    if (bad := _valid(PackingIn if table == "packing" else BikeSpotIn, {**old, **changed})) is not None:
        return None, f"'{label}' 고치기: {bad} 값이 맞지 않아요"
    rows[key] = {**old, **changed}
    return {"op": "update", "table": table, "id": key, "before": {k: old.get(k) for k in changed},
            "after": changed, "reason": reason, "name": label}, None


def _check_all(changes: list[dict], packing_rows: list[dict], spot_rows: list[dict]) -> tuple[list[dict], list[str]]:
    packing = {p["id"]: dict(p) for p in packing_rows}
    spots = {s["id"]: dict(s) for s in spot_rows}
    next_id = [max(packing, default=0) + 1]
    ok, skipped = [], []
    for ch in changes[:MAX_CHANGES]:
        good, why = check(ch if isinstance(ch, dict) else {}, packing, spots, next_id)
        ok.append(good) if good else skipped.append(why)
    return ok, skipped


def _as_ai(ch: dict) -> dict:
    """미리보기 한 줄 → AI 답과 같은 모양 {op, table, id, fields, reason}. 새 준비물 번호는 서버가 다시 매기므로 add 엔 id 를 뺌."""
    fields = {k: v for k, v in (ch.get("after") or {}).items() if k != "id"}
    return {"op": ch.get("op"), "table": ch.get("table"), "id": None if ch.get("op") == "add" else ch.get("id"),
            "fields": fields, "reason": ch.get("reason", "")}


def _draft_line(n: int, ch: dict) -> str:
    c = _as_ai(ch)
    who = "" if c["op"] == "add" else f" id={c['id']}"
    return f"- 초안{n} {c['op']} {c['table']}{who} fields={json.dumps(c['fields'], ensure_ascii=False)} 까닭={c['reason']}"


def _same_key(c: dict) -> tuple:
    """같은 항목인지 알아보는 열쇠: 준비물 추가는 이름(빈칸 무시), 나머지는 표·id."""
    if c.get("op") == "add":
        return ("add", c.get("table"), str((c.get("fields") or {}).get("name", "")).replace(" ", ""))
    return (c.get("table"), str(c.get("id")))


def merge_draft(draft: list[dict], drop, raw: list[dict]) -> list[dict]:
    """초안은 그대로 두고 → drop 에 든 초안 번호는 빼고 → AI 가 같은 항목을 다시 주면 그것으로 바꾸고 → 새 항목은 뒤에.
    AI 에게 초안 전체를 다시 쓰게 하면 말하지 않은 항목을 빠뜨리는 일이 있어서 (2026-12-07 실제 Gemini 로 확인)."""
    dropped = {str(d).strip() for d in (drop if isinstance(drop, list) else [])}
    fresh = {_same_key(c): c for c in raw}
    merged, used = [], set()
    for n, ch in enumerate(draft, 1):
        if f"초안{n}" in dropped:
            continue
        c = _as_ai(ch)
        key = _same_key(c)
        merged.append(fresh.get(key, c))
        used.add(key)
    return merged + [c for c in raw if _same_key(c) not in used]


def plan(message: str, packing: list[dict], spots: list[dict], *, limit,
         history: list[dict] | None = None, draft: list[dict] | None = None) -> dict:
    """AI 에게 묻고 검사한 제안. history·draft 가 있으면 이어 말하기 (초안에 AI 의 고침·뺌을 합친 새 초안 전체).
    AI 를 못 쓰면 gemini.AiUnavailable(한도면 AiLimited) 를 그대로 올림."""
    history = [h for h in (history or []) if isinstance(h, dict)][-MAX_HISTORY:]
    draft = [d for d in (draft or []) if isinstance(d, dict)][:50]
    talk = "\n".join(f"{'관리자' if h.get('role') == 'user' else 'AI'}: {str(h.get('text', ''))[:MAX_TEXT]}" for h in history)
    # 대화·초안에 나온 쉼터만 보냄 (이어 말하기에서 "그 쉼터" 라고 해도 앞 대화에 이름이 있으니까)
    near = mentioned_spots(spots, " ".join([message, talk, *(str(d.get("id")) for d in draft if d.get("table") == "spots")]))
    text = (f"준비물 {len(packing)}개:\n" + "\n".join(_packing_line(p) for p in packing)
            + ("\n\n대화·초안에 나온 쉼터:\n" + "\n".join(_spot_line(s) for s in near) if near else "\n\n대화·초안에 나온 쉼터: 없음")
            + f"\n\n앞 대화:\n{talk or '(없음)'}"
            + "\n\n지금 초안:\n" + ("\n".join(_draft_line(n, d) for n, d in enumerate(draft, 1)) or "(없음 — 처음 묻는 말)")
            + f"\n\n관리자의 새 말: {message}")
    got, model = gemini.ask_json(SYSTEM_PROMPT, text, timeout=20, limit=limit)
    raw = [c for c in (got.get("changes") if isinstance(got.get("changes"), list) else []) if isinstance(c, dict)]
    merged = merge_draft(draft, got.get("drop"), raw)
    changes, skipped = _check_all([{**c, "after": None} for c in merged], packing, spots)
    return {"reply": str(got.get("reply") or got.get("summary") or "")[:300], "summary": str(got.get("summary") or "")[:300],
            "changes": changes, "skipped": skipped, "model": model}


def apply(repo, changes: list[dict]) -> dict:
    """화면이 고른 제안을 다시 검사하고 반영. → {applied, skipped}"""
    ok, skipped = _check_all(changes, repo.list_packing(), repo.list_bike_spots())
    applied = 0
    for ch in ok:
        table = TABLES[ch["table"]]
        if ch["op"] == "add":
            done = repo.insert_row(table, ch["after"]) is not None
        elif ch["op"] == "update":
            done = repo.update_row(table, ch["id"], ch["after"]) is not None
        else:
            done = repo.delete_row(table, ch["id"])
        applied += 1 if done else 0
        if not done:
            skipped.append(f"{ch['id']} 은(는) 반영하지 못했어요")
    return {"applied": applied, "skipped": skipped}
