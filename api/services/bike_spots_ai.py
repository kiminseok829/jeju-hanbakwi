"""구간의 쉬어 갈 곳 추천 (/bike/segments/{id}/recommend).

왜 고정된 "대표 쉼터" 를 없앴나 (2026-12-02):
  늘 같은 곳, 특히 카페 한 곳을 맨 위에 내세우면 "광고 받았나?" 하고 오히려 믿지 않게 됩니다.
  그래서 랜드마크(해변·절벽·오름·폭포·포구 등, 가게가 아닌 곳) 가운데 하나를 매번 무작위로 고르고,
  AI 는 그곳에 들를 이유와 나머지 곳을 둘러보는 순서만 정합니다. 가게(카페)는 언제나 맨 뒤에 둡니다.

2026-12-07: 쉼터가 구간마다 12~30곳으로 늘어, 대표를 1곳 → 4곳으로 늘리고 AI 가 고르게 했습니다.
  AI 는 가게가 아닌 곳 가운데 경치·쉬기 좋은 4곳을 고르고 이유를 붙입니다. AI 를 못 쓰면 무작위 4곳.
  "다른 곳 추천받기" 때는 방금 본 곳들(exclude)을 대표 후보에서 뺍니다.
  나머지 곳의 이유는 AI 에게 묻지 않고 소개글을 씁니다 — 30곳 이유를 다 쓰게 하면 10초를 넘겨 AI 를 못 쓰게 돼서.

이 파일은 DB 를 모르고, 받은 목록으로만 계산합니다. 무작위는 rng 로 받아서 테스트에서 결과를 고정할 수 있습니다.
"""

import random

from services import gemini

# 가게로 보는 것: 분류가 카페이거나, 이름에 가게 낱말이 든 곳 (예: "세화해변 카페거리" 는 마을길이지만 가게 거리)
SHOP_KINDS = {"카페"}
SHOP_WORDS = ("카페", "커피", "식당", "맛집", "베이커리")
MAX_REASON = 120
PICK_COUNT = 4

SYSTEM_PROMPT = """너는 제주 자전거 일주 라이더에게 길가의 쉬어 갈 곳을 소개하는 담백한 도우미다.
입력: 구간 이름, 대표 후보 목록, 그 구간의 나머지 곳 목록(id, 이름, 분류, 길에서 떨어진 정도, 쉬는 시간, 설명, 라이더 한마디).
- picks: 대표 후보 가운데 라이더가 들르기 좋은 곳 4곳을 고르고, 곳마다 들를 이유를 라이더 입장에서 한국어 한 문장(60자 안팎)으로.
  경치·쉬기 좋은 점·사진·바람 같은 실제 도움이 되는 말. 한 종류(예: 해변)만 몰리지 않게 섞는다.
- 광고처럼 들리면 안 된다. 특정 가게를 치켜세우거나 "꼭 가야 할", "최고의" 같은 말을 쓰지 않는다. 카페는 "커피 한 잔 쉬어 가기" 정도로만 담백하게.
- 목록에 있는 사실(설명·라이더 한마디)만 쓰고, 가격·메뉴·운영 시간처럼 목록에 없는 것은 지어내지 않는다. 목록에 없는 id 는 넣지 않는다.
- 반드시 JSON 한 개로만 답한다: {"picks": [{"id": "...", "reason": "..."}]}"""


def is_shop(spot: dict) -> bool:
    return spot.get("kind") in SHOP_KINDS or any(w in spot.get("name", "") for w in SHOP_WORDS)


def pick_candidates(spots: list[dict], exclude: set[str] | None = None) -> list[dict]:
    """대표가 될 수 있는 곳: 가게가 아닌 곳(없으면 전부). 방금 본 곳(exclude)은 빼되, 빼면 4곳이 안 되면 그대로 둠."""
    candidates = [s for s in spots if not is_shop(s)] or spots
    fresh = [s for s in candidates if s["id"] not in (exclude or set())]
    return fresh if len(fresh) >= min(PICK_COUNT, len(candidates)) else candidates


def pick_random(spots: list[dict], rng: random.Random, exclude: set[str] | None = None) -> list[dict]:
    """AI 를 못 쓸 때의 대표 4곳. 방금 본 곳을 먼저 피하고, 모자라면 그곳들로 채웁니다."""
    candidates = [s for s in spots if not is_shop(s)] or spots
    fresh = [s for s in candidates if s["id"] not in (exclude or set())]
    stale = [s for s in candidates if s["id"] in (exclude or set())]
    rng.shuffle(fresh)
    rng.shuffle(stale)
    return (fresh + stale)[:PICK_COUNT]


def _fallback_reason(spot: dict) -> str:
    return (spot.get("rider_tip") or spot.get("description") or f"{spot['kind']} · 쉬어 가기 약 {spot['stay_min']}분").strip()[:MAX_REASON]


def _line(s: dict) -> str:
    return f"{s['id']} {s['name']}[{s['kind']}] {s['detour']}, 약 {s['stay_min']}분 — {s.get('description', '')} / 라이더 한마디: {s.get('rider_tip', '')}"


def _reasons(items, known: set[str]) -> dict[str, str]:
    """AI 답의 [{id, reason}] → {id: reason}. 목록에 없는 id·같은 id 두 번은 버림 (순서는 지킴)."""
    out = {}
    for m in items or []:
        if isinstance(m, dict) and str(m.get("id")) in known and str(m.get("id")) not in out:
            out[str(m["id"])] = str(m.get("reason", "")).strip()[:MAX_REASON]
    return out


def recommend(segment_name: str, spots: list[dict], rng: random.Random, exclude: set[str] | None = None, *, limit) -> dict:
    """{picks, landmark, more, source, model, notice}. 곳마다 reason(들를 이유 한 줄)이 붙습니다.
    landmark 는 picks[0], more 는 landmark 를 뺀 나머지(picks 의 나머지 3곳이 앞). 예전 화면·앱이 쓰던 모양을 지키려고.
    limit: AI 사용량 확인 함수. 한도면 라이더 한마디(없으면 설명)로 대신하고 notice(까닭)를 붙입니다."""
    if not spots:
        return {"picks": [], "landmark": None, "more": [], "source": "local", "model": None}
    candidates = pick_candidates(spots, exclude)
    cand_ids = {s["id"] for s in candidates}
    shuffled = list(spots)
    rng.shuffle(shuffled)  # AI 가 늘 같은 곳을 고르지 않게, 그리고 AI 가 없을 때의 순서도 매번 달라지게

    pick_reasons, more_reasons, source, model, notice = {}, {}, "local", None, None
    try:
        text = (f"구간: {segment_name}\n대표 후보:\n" + "\n".join(_line(s) for s in shuffled if s["id"] in cand_ids)
                + "\n나머지 곳:\n" + "\n".join(_line(s) for s in shuffled if s["id"] not in cand_ids))
        got, model = gemini.ask_json(SYSTEM_PROMPT, text, limit=limit)
        pick_reasons = dict(list(_reasons(got.get("picks"), cand_ids).items())[:PICK_COUNT])
        if not pick_reasons:
            raise gemini.AiUnavailable("empty")
        more_reasons = _reasons(got.get("more"), {s["id"] for s in spots} - set(pick_reasons))
        source = "ai"
    except gemini.AiUnavailable as e:
        model, notice = None, getattr(e, "notice", None)

    by_id = {s["id"]: s for s in spots}
    picked = [by_id[i] for i in pick_reasons]
    # AI 가 4곳을 다 못 골랐으면(지어낸 곳·가게를 버려서) 무작위로 채움
    picked += pick_random([s for s in candidates if s["id"] not in pick_reasons], rng, exclude)[: PICK_COUNT - len(picked)]
    picks = [{**s, "reason": pick_reasons.get(s["id"]) or _fallback_reason(s)} for s in picked]

    picked_ids = {s["id"] for s in picked}
    order = list(more_reasons) + [s["id"] for s in shuffled if s["id"] not in more_reasons and s["id"] not in picked_ids]
    rest = [{**by_id[i], "reason": more_reasons.get(i) or _fallback_reason(by_id[i])} for i in order]
    rest = sorted(rest, key=is_shop)  # 가게는 AI 가 어떤 순서를 주든 맨 뒤로 (sorted 는 같은 값끼리의 순서를 지킴)
    return {"picks": picks, "landmark": picks[0] if picks else None, "more": picks[1:] + rest,
            "source": source, "model": model, "notice": notice}
