"""구간의 쉬어 갈 곳 추천 (/bike/segments/{id}/recommend).

왜 고정된 "대표 쉼터" 를 없앴나 (2026-12-02):
  늘 같은 곳, 특히 카페 한 곳을 맨 위에 내세우면 "광고 받았나?" 하고 오히려 믿지 않게 됩니다.
  그래서 랜드마크(해변·절벽·오름·폭포·포구 등, 가게가 아닌 곳) 가운데 하나를 매번 무작위로 고르고,
  AI 는 그곳에 들를 이유와 나머지 곳을 둘러보는 순서만 정합니다. 가게(카페)는 언제나 맨 뒤에 둡니다.

이 파일은 DB 를 모르고, 받은 목록으로만 계산합니다. 무작위는 rng 로 받아서 테스트에서 결과를 고정할 수 있습니다.
"""

import random

from services import gemini

# 가게로 보는 것: 분류가 카페이거나, 이름에 가게 낱말이 든 곳 (예: "세화해변 카페거리" 는 마을길이지만 가게 거리)
SHOP_KINDS = {"카페"}
SHOP_WORDS = ("카페", "커피", "식당", "맛집", "베이커리")
MAX_REASON = 120

SYSTEM_PROMPT = """너는 제주 자전거 일주 라이더에게 길가의 쉬어 갈 곳을 소개하는 담백한 도우미다.
입력: 구간 이름, 이번에 무작위로 뽑힌 랜드마크 하나, 그 구간의 나머지 곳 목록(id, 이름, 분류, 길에서 떨어진 정도, 쉬는 시간, 설명, 라이더 한마디).
- reason: 랜드마크에 들를 이유를 라이더 입장에서 한국어 한 문장(60자 안팎)으로. 경치·쉬기 좋은 점·사진·바람 같은 실제 도움이 되는 말.
- more: 나머지 곳을 라이더가 둘러보기 좋은 순서로 모두 넣고, 곳마다 들를 이유를 한 문장(50자 안팎)으로.
- 광고처럼 들리면 안 된다. 특정 가게를 치켜세우거나 "꼭 가야 할", "최고의" 같은 말을 쓰지 않는다. 카페는 "커피 한 잔 쉬어 가기" 정도로만 담백하게.
- 목록에 있는 사실(설명·라이더 한마디)만 쓰고, 가격·메뉴·운영 시간처럼 목록에 없는 것은 지어내지 않는다. 목록에 없는 id 는 넣지 않는다.
- 반드시 JSON 한 개로만 답한다: {"reason": "...", "more": [{"id": "...", "reason": "..."}]}"""


def is_shop(spot: dict) -> bool:
    return spot.get("kind") in SHOP_KINDS or any(w in spot.get("name", "") for w in SHOP_WORDS)


def pick_landmark(spots: list[dict], rng: random.Random, exclude: str | None = None) -> dict | None:
    """가게가 아닌 곳 가운데 하나를 무작위로. [exclude] 는 "다른 곳 추천받기" 때 방금 본 곳(다른 후보가 있으면 뺌)."""
    candidates = [s for s in spots if not is_shop(s)] or spots
    if exclude and len(candidates) > 1:
        candidates = [s for s in candidates if s["id"] != exclude]
    return rng.choice(candidates) if candidates else None


def _fallback_reason(spot: dict) -> str:
    return (spot.get("rider_tip") or spot.get("description") or f"{spot['kind']} · 쉬어 가기 약 {spot['stay_min']}분").strip()[:MAX_REASON]


def _line(s: dict) -> str:
    return f"{s['id']} {s['name']}[{s['kind']}] {s['detour']}, 약 {s['stay_min']}분 — {s.get('description', '')} / 라이더 한마디: {s.get('rider_tip', '')}"


def recommend(segment_name: str, spots: list[dict], rng: random.Random, exclude: str | None = None, *, limit) -> dict:
    """{landmark, more, source, model, notice}. landmark·more 의 곳마다 reason(들를 이유 한 줄)이 붙습니다.
    limit: AI 사용량 확인 함수. 한도면 라이더 한마디로 대신하고 notice(까닭)를 붙입니다."""
    landmark = pick_landmark(spots, rng, exclude)
    if landmark is None:
        return {"landmark": None, "more": [], "source": "local", "model": None}
    others = [s for s in spots if s["id"] != landmark["id"]]
    rng.shuffle(others)  # AI 가 없을 때의 순서도 매번 달라지게

    reason, order, reasons, source, model, notice = _fallback_reason(landmark), [s["id"] for s in others], {}, "local", None, None
    try:
        text = (f"구간: {segment_name}\n랜드마크(무작위로 뽑힘): {_line(landmark)}\n나머지 곳:\n"
                + "\n".join(_line(s) for s in others))
        got, model = gemini.ask_json(SYSTEM_PROMPT, text, limit=limit)
        ai_reason = str(got.get("reason", "")).strip()
        if not ai_reason:
            raise gemini.AiUnavailable("empty")
        reason, source = ai_reason[:MAX_REASON], "ai"
        known = {s["id"] for s in others}
        for m in got.get("more") or []:
            if isinstance(m, dict) and str(m.get("id")) in known and str(m.get("id")) not in reasons:
                reasons[str(m["id"])] = str(m.get("reason", "")).strip()[:MAX_REASON]
        # AI 가 고른 순서 + AI 가 빠뜨린 곳은 뒤에 (지어낸 id 는 위에서 이미 버림)
        order = list(reasons) + [i for i in order if i not in reasons]
    except gemini.AiUnavailable as e:
        model, notice = None, getattr(e, "notice", None)

    by_id = {s["id"]: s for s in others}
    more = [{**by_id[i], "reason": reasons.get(i) or _fallback_reason(by_id[i])} for i in order]
    # 가게는 AI 가 어떤 순서를 주든 맨 뒤로 (sorted 는 같은 값끼리의 순서를 지킴)
    more = sorted(more, key=is_shop)
    return {"landmark": {**landmark, "reason": reason}, "more": more, "source": source, "model": model, "notice": notice}
