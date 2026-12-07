"""자전거 AI 일정 (/bike/plan). bike/plan.js 의 대화 흐름을 서버로 옮겼습니다.

AI 는 말의 종류(action)와 날마다 한마디(tip)만 정하고, 하루 나누기는 bike_plan.py 가 계산합니다.
  - keep: 나누기 그대로 · rebalance: days_count 일로 가장 고르게 · custom: AI 가 고른 도착지(검사 후)
AI 가 자주 틀리는 것(날 수를 멋대로 늘리기, 하루 최대 거리 놓치기)은 사용자의 말을 직접 읽어 바로잡습니다.
키가 없거나 AI 가 실패하면 말에서 날 수·최대 거리만 읽어 계산으로 나누고 source="local" 로 알려 줍니다.
"""

import math

from services import gemini
from services.bike_plan import (
    anchored_split, build_loop, days_from_ends, ends_from_ids, fine_stops, max_days, make_stops, mentions_days, min_days,
    parse_days, parse_max_km, places_from, public, rule_tip, slice_loop, split_even, trip_name, wants_fine,
)

MAX_MESSAGE = 300
MAX_HISTORY = 8
PLAN_TIMEOUT = 20  # 일정은 답이 길어 질문보다 조금 더 기다립니다(초)

SYSTEM_PROMPT = """너는 제주 자전거 일주(인증센터 10곳) 일정을 짜 주는 친절한 도우미다.
FACTS 에 "멈출 수 있는 곳"(출발점에서 몇 km)·구간·지금 일정과, 서버가 미리 계산한 표가 있다.
하루는 인증센터(id 가 C 로 시작)에서 끝내는 것이 기본이고, 멈출 수 있는 곳에 쉼터·포구가 있으면 거기서도 끝낼 수 있다.

먼저 사용자의 말이 어떤 종류인지 action 으로 고른다. 거리 계산은 서버가 하므로 너는 직접 더하거나 나누지 않는다.
- "keep": 하루 나누기는 그대로 두고 한마디만 쓰거나 고칠 때. (처음 일정 짜기, "한마디 다시 써 줘", 일정과 상관없는 질문 등)
- "rebalance": 날 수를 바꾸거나("4박 5일로", "하루 더"), 고르게 다시 나눠 달라거나("둘째 날이 길어"), "하루 ○km 이하" 처럼 최대 거리를 말할 때.
  days_count 에 날 수(1 이상의 정수)를 넣는다. 날 수는 FACTS 의 "날 수별 가장 고른 나누기" 를 보고 고른다.
  "불가능" 이면 일정은 그대로 두고(keep) reply 에 솔직하게 이유를 말한다.
- "custom": "○○에서 묵고 싶어" 처럼 특정 날의 도착지를 직접 정해야 할 때만. days 의 to 에 멈출 수 있는 곳의 id 를 달리는 순서대로 쓰고, 마지막 날 to 는 "한 바퀴 끝" 의 id 다.

days: 날마다 {"to": 멈출 곳 id, "tip": 한마디}. keep·rebalance 에서는 지금 일정 또는 표의 to 를 그대로 옮겨 적고 tip 을 쓴다.
tip 은 그날을 위한 짧은 한 문장 조언(오르막·바람·점심·쉬어 갈 곳·묵을 곳 등). 장소 이름은 FACTS 에 있는 곳만 쓰고 지어내지 않는다.
reply 는 무엇을 왜 바꿨는지(또는 왜 못 바꾸는지) 한국어 1~3문장. km 숫자는 FACTS 에 있는 숫자만 쓴다.
일정 이름은 "1박 2일", "2박 3일" 처럼 쓴다.
반드시 JSON 한 개로만 답한다: {"reply": "...", "action": "keep|rebalance|custom", "days_count": 3, "days": [{"to": "C3", "tip": "..."}]}"""


def build_facts(stops, segments, checkpoints, plan, days, start_name) -> str:
    names = {c["id"]: c["name"] for c in checkpoints}
    n_max = max_days(stops)
    table = []
    # 세밀한 목록은 날 수가 많아서 1~10일과 지금 날 수 근처만 (웹 plan.js 와 같음 — 표가 너무 길어지지 않게)
    for d in sorted({*range(1, min(n_max, 10) + 1), *range(max(1, days - 2), min(n_max, days + 2) + 1)}):
        p = split_even(stops, d, segments)
        ids = ",".join(x["to_id"] for x in p)
        kms = "·".join(f"{x['km']:g}" for x in p)
        table.append(f"{d}일({trip_name(d)}) to=[{ids}] {kms}km (가장 긴 날 {max(x['km'] for x in p):g}km)")
    limits = []
    for km in (30, 40, 50, 60, 70, 80, 100, 120, 150):
        need = min_days(stops, km)
        limits.append(f"{km}km 이하: {'불가능' if need == math.inf else f'{need}일'}")
    gaps = [(stops[k]["name"], stops[k + 1]["name"], stops[k + 1]["km"] - stops[k]["km"]) for k in range(len(stops) - 1)]
    widest = max(gaps, key=lambda g: g[2])
    return "\n".join([
        f"날 수: {days} ({trip_name(days)}), 출발 인증센터: {start_name}",
        "멈출 수 있는 곳 (id 이름 출발점에서 km, 달리는 순서): " + ", ".join(
            f"{s['id']} {s['name']} {s['km']:.1f}km{'(한 바퀴 끝)' if s.get('end') else ''}" for s in stops),
        "구간 (출발→도착, km, 최고 고도): " + "; ".join(
            f"{names.get(s['from_checkpoint'], '')}→{names.get(s['to_checkpoint'], '')} {float(s['km']):g}km 최고{s.get('max_height') or 0}m" for s in segments),
        "지금 일정: " + " / ".join(f"{d['day']}일차 to={d['to_id']} ({d['from_name']}→{d['to_name']}, {d['km']:g}km)" for d in plan),
        f"멈출 곳 사이 가장 먼 간격: {widest[0]}→{widest[1]} {widest[2]:.1f}km",
        "날 수별 가장 고른 나누기: " + " / ".join(table),
        "하루 최대 거리 조건 → 필요한 날 수: " + ", ".join(limits),
    ])


def _current(stops: list[dict], current_in: list[dict], days: int, segments: list[dict]) -> list[dict]:
    """화면이 보낸 지금 일정(날마다 끝나는 곳 id) → 날짜별 일정. 못 쓰면 days 일로 고르게."""
    ends = ends_from_ids([c.get("to_id") for c in current_in], stops) if current_in else None
    if not ends:
        return split_even(stops, days, segments)
    current = days_from_ends(stops, ends, segments)
    for d, c in zip(current, current_in):
        d["tip"] = str(c.get("tip") or "")[:120]
    return current


def make_plan(req: dict, checkpoints: list[dict], segments: list[dict], *, limit,
              route: dict | None = None, spots: list[dict] = (), landmarks: list[dict] = ()) -> dict:
    """req: {message, days, start, current: [{to_id, tip}], history: [{role, text}], auto}.
    limit: AI 사용량 확인 함수. 한도면 거리로만 나누고 notice(까닭)를 붙입니다.
    route(구간 id → 길 점)·spots·landmarks 가 있으면 "세밀한 조절"(쉼터·포구에서도 하루를 끝냄)을 할 수 있고,
    날마다 그날 길(points)을 붙여 돌려줍니다.

    돌려주는 값: {reply, summary, notes, source, model, notice, start, trip_name, fine, days: [...]}
    """
    message = str(req.get("message", "")).strip()[:MAX_MESSAGE]
    auto = bool(req.get("auto"))  # 화면이 저절로 보낸 말(처음 열 때·조건 바꿀 때) — 사용자의 말로 읽지 않음
    cp_stops = make_stops(checkpoints, segments, int(req.get("start") or 1))
    start_id = int(cp_stops[0]["id"][1:])
    loop = build_loop(route, segments, start_id) if route else None
    all_stops = fine_stops(cp_stops, loop, places_from(list(spots), list(landmarks))) if loop else cp_stops

    current_in = req.get("current") or []
    asked = int(req.get("days") or 3)
    # 세밀하게: 사용자가 그렇게 말했거나, 지금 일정이 이미 쉼터·포구에서 끝나거나, 인증센터만으로는 모자란 날 수
    fine = ((not auto and wants_fine(message)) or asked > max_days(cp_stops)
            or any(not str(c.get("to_id", "C")).startswith("C") for c in current_in))
    stops = all_stops if fine else cp_stops
    n_max = max_days(stops)
    days = max(1, min(asked, n_max))
    current = _current(stops, current_in, days, segments)

    history = [h for h in (req.get("history") or []) if isinstance(h, dict)][-MAX_HISTORY:]
    talk = "\n".join(f"{'사용자' if h.get('role') == 'user' else '도우미'}: {str(h.get('text', ''))[:MAX_MESSAGE]}" for h in history)
    facts = build_facts(stops, segments, checkpoints, current, len(current), stops[0]["name"])

    try:
        data, model = gemini.ask_json(SYSTEM_PROMPT, f"FACTS:\n{facts}\n\n앞 대화:\n{talk or '(없음)'}\n\n사용자: {message}",
                                      timeout=PLAN_TIMEOUT, limit=limit)
        source, notice = "ai", None
        action = data.get("action") if data.get("action") in ("keep", "rebalance", "custom") else "custom"
        count = data.get("days_count") if isinstance(data.get("days_count"), int) else None
        ai_days = data.get("days") if isinstance(data.get("days"), list) else []
        ai_reply = str(data.get("reply", "")).strip()[:500]
    except gemini.AiUnavailable as e:
        data, model, source, ai_days, ai_reply = None, None, "local", [], ""
        notice = getattr(e, "notice", None)  # 사용량 한도면 까닭, 아니면 None
        count = None if auto else parse_days(message, len(current))
        action = "rebalance" if count else "keep"
    ai_choice = (action, count)

    notes: list[str] = []
    said_days = not auto and mentions_days(message)
    cap = None if auto else parse_max_km(message)
    cap_reply = ""
    if cap:
        need = min_days(stops, cap)
        if need == math.inf:
            action = "keep"
            gap = max(stops[k + 1]["km"] - stops[k]["km"] for k in range(len(stops) - 1))
            cap_reply = f"{'멈출 수 있는 곳' if stops is not cp_stops else '인증센터'} 사이가 가장 먼 곳이 {gap:.1f}km 라 하루 {cap:g}km 이하로는 나눌 수 없어요. 일정은 그대로 뒀어요."
        else:
            base = count if said_days and count else len(current)
            longest = max(d["km"] for d in split_even(stops, base, segments))
            count = base if longest <= cap else need
            action = "rebalance"
            cap_reply = f"하루 {round(cap)}km 이하가 되도록 {trip_name(count)}로 나눴어요."
    elif not said_days and action == "rebalance":
        count = len(current)  # "다시 고르게 나눠 줘" 는 같은 날 수로 (AI 가 날을 멋대로 늘리는 일이 있어서)

    # 인증센터만으로는 끊을 수 없는 날 수면 쉼터·포구에서도 멈추게 바꿈 (웹의 autoFine)
    if action == "rebalance" and count and count > n_max and stops is cp_stops and all_stops is not cp_stops:
        notes.append(f"인증센터는 {max_days(cp_stops)}곳 사이라 {trip_name(count)}은 인증센터에서만 끊을 수 없어서, 쉼터·포구에서도 멈추도록 나눴어요.")
        stops, n_max = all_stops, max_days(all_stops)
        current = _current(stops, current_in, len(current), segments)

    # AI 의 도착지·한마디 (지어낸 곳은 버림)
    ai_ends = ends_from_ids([d.get("to") for d in ai_days if isinstance(d, dict)], stops)
    ai_plan = days_from_ends(stops, ai_ends, segments) if ai_ends else []
    tips = [str(d.get("tip") or "").strip()[:120] for d in ai_days if isinstance(d, dict)]
    for k, d in enumerate(ai_plan):
        d["tip"] = tips[k] if k < len(tips) else ""

    plan = None
    if action == "rebalance" and count:
        if count > n_max:
            notes.append(f"멈출 수 있는 곳이 {n_max}곳 사이라 {trip_name(n_max)}까지 나눌 수 있어요.")
        plan = split_even(stops, count, segments)
    elif action == "custom" and ai_plan:
        anchors = [] if auto else [(d["day"], d["_to"]) for d in ai_plan[:-1] if d["to_name"] and d["to_name"] in message]
        if anchors:
            plan = anchored_split(stops, len(ai_plan) if said_days else len(current), anchors, segments)
        elif auto or said_days or len(ai_plan) == len(current):
            plan = ai_plan
        else:
            plan = split_even(stops, len(current), segments)  # 말하지 않았는데 날 수가 바뀌면 원래 날 수로
    if plan is None:
        plan = current  # keep (또는 AI 답을 쓸 수 없을 때)
        keep_old = True
    else:
        keep_old = False

    # 한마디 옮겨 붙이기: 출발·도착이 같은 날의 AI 한마디 → (keep 이면) 원래 한마디 → 기본 한마디
    tip_of = {(d["_from"], d["_to"]): d["tip"] for d in ai_plan if d["tip"]}
    old_tip = {(d["_from"], d["_to"]): d["tip"] for d in current if d["tip"]}
    for d in plan:
        key = (d["_from"], d["_to"])
        d["tip"] = tip_of.get(key) or (old_tip.get(key) if keep_old or source == "local" else "") or rule_tip(d)

    overridden = (action, count) != ai_choice
    if source == "local":
        reply = (f"{notice} 그동안은 거리로만 나눴어요. " if notice else "지금은 AI 와 연결이 안 돼서 거리로만 나눴어요. ") + (cap_reply or (f"{trip_name(len(plan))}로 가장 고르게 나눴어요." if action == "rebalance" else "일정은 그대로예요."))
    elif cap_reply:
        reply = cap_reply
    elif overridden:
        how = "쉼터·포구에서도 멈추게" if any(not d["to_id"].startswith("C") for d in plan[:-1]) else "인증센터에서 하루를 마치게"
        reply = f"{trip_name(len(plan))}로 {how} 가장 고르게 나눴어요."
    else:
        reply = ai_reply or "일정을 짰어요. 아래에서 확인해 보세요."

    same = [d["to_id"] for d in plan] == [d["to_id"] for d in current]
    summary = " · ".join(f"{d['day']}일차 {d['km']:g}km" for d in plan) + ("  (하루 나누기는 그대로예요)" if same and not auto else "")
    if loop:
        for d in plan:
            d["points"] = slice_loop(loop, d["_from_km"], d["_to_km"])  # 앱 전체 루트 지도가 그날 길을 그림
    return {
        "reply": reply, "summary": summary, "notes": notes, "source": source, "model": model, "notice": notice,
        "start": start_id, "trip_name": trip_name(len(plan)), "fine": stops is not cp_stops, "days": public(plan),
    }
