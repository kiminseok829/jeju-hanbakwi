"""자전거 AI 질문 (/bike/ask). bike/ask.js 의 흐름을 서버로 옮겼습니다.

  1) DB 자료(구간·인증센터·쉼터·준비물)를 "항목" 으로 정리합니다. 항목마다 id·제목·한 줄 설명·AI 에게 줄 사실.
  2) 질문과 사실을 Gemini 에 보내 {answer, refs} 를 받습니다. refs 는 항목 id 중 있는 것만 씁니다(지어낸 것은 버림).
  3) 키가 없거나 AI 가 실패하면 local_answer() 가 자료로 직접 계산해 답합니다. (화면이 멈추지 않게)

이 파일은 DB 를 모르고, 받은 목록으로만 계산합니다. 그래서 가짜 자료로 바로 테스트할 수 있습니다.
"""

import re

from services import gemini

MAX_QUESTION = 200

SYSTEM_PROMPT = """너는 제주 자전거 일주를 잘 아는 친절한 여행 도우미다.
- 질문에 네가 아는 지식으로 자유롭게, 한국어 3~5문장으로 답한다. 자전거 여행자에게 실제로 도움이 되는 팁을 준다.
- 아래 FACTS 는 참고 자료다. 질문과 관련 있으면 FACTS 의 숫자(거리·고도·경사·시간)를 답에 자연스럽게 섞는다.
- FACTS 에 없는 질문이면 FACTS 는 무시하고 네 지식으로만 답한다.
- 답에는 "사이트", "자료", "FACTS", "정보가 없" 같은 말을 쓰지 않는다. 바로 본론을 말한다.
- 확실하지 않은 세부 사항(가게 이름, 가격, 운영 시간 등)만 "출발 전 확인해 보세요" 처럼 짧게 덧붙인다.
- refs 에는 이어서 보면 좋을 FACTS 항목의 id 를 관련도 순으로 최대 4개 넣는다. FACTS 에 없는 id 는 넣지 않는다.
- 반드시 JSON 한 개로만 답한다: {"answer": "...", "refs": ["id", ...]}"""


def seg_name(s: dict) -> str:
    return f"{s['from_name']} → {s['to_name']}"


def steep_text(s: dict) -> str:
    st = s.get("steepest")
    if not st:
        return "뚜렷한 오르막 없음"
    return f"{st['from_km']:g}~{st['to_km']:g}km 지점 +{st['rise']}m (약 {st['grade']}%)"


def build_items(checkpoints: list[dict], segments: list[dict], spots: list[dict], packing: list[dict]) -> dict[str, dict]:
    """id → {kind, title, sub, fact}. segments 는 services.bike.build_segment 를 거친 것."""
    total = sum(float(s["km"]) for s in segments) or 1
    items: dict[str, dict] = {}
    if segments:
        top = max(segments, key=lambda s: s.get("max_height") or 0)
        climb = sum(s["climb"] for s in segments)
        flat = sum(float(s["km"]) for s in segments if s["level"] == "평지")
        minutes = sum(s.get("minutes") or 0 for s in segments)
        items["section-profile"] = {
            "kind": "통계", "title": "한눈에 보는 오르막",
            "sub": f"가장 높은 곳 {top['max_height']}m · 오르는 높이 합 약 {climb}m · 평지 {round(flat / total * 100)}%",
            "fact": f"일주 전체 {total:g}km, 인증센터 {len(checkpoints)}곳. 가장 높은 곳 {top['max_height']}m({seg_name(top)} 구간). "
                    f"오르는 높이 합 약 {climb}m. 평지 {flat:g}km({round(flat / total * 100)}%). 달리는 시간 합 약 {minutes // 60}시간 {minutes % 60}분.",
        }
        items["section-days"] = {
            "kind": "일정", "title": "며칠 동안 달려 볼까요? (AI 일정 짜기)",
            "sub": " · ".join(f"{d - 1}박 {d}일 하루 {round(total / d)}km" for d in (2, 3, 4)),
            "fact": "하루 평균 거리: " + ", ".join(f"{d}일 {round(total / d)}km" for d in (2, 3, 4, 5)) + ". AI 일정 짜기로 날마다 어디까지 갈지 정할 수 있음.",
        }
    items["section-packing"] = {
        "kind": "목록", "title": "준비물 체크리스트",
        "sub": f"{len(packing)}가지 · 의외로 놓치기 쉬운 것 {sum(1 for p in packing if p.get('surprise'))}가지",
        "fact": "준비물 체크리스트가 있음.",
    }
    items["section-stay"] = {
        "kind": "목록", "title": "인증센터 근처에서 묵기", "sub": "인증센터 기준 · Trip.com 가까운 순 검색",
        "fact": "숙소는 인증센터 기준으로 찾고 Trip.com 에서 가까운 순으로 검색됨. 자전거 보관 여부는 숙소에 직접 물어봐야 함.",
    }
    seg_by_id = {s["id"]: s for s in segments}
    for s in segments:
        items[f"seg-{s['id']}"] = {
            "kind": "구간", "title": seg_name(s),
            "sub": f"{float(s['km']):g}km · 최고 {s.get('max_height') or 0}m · {s['level']}",
            "fact": f"{seg_name(s)} 구간: 공식 {float(s['km']):g}km, 약 {s.get('minutes') or 0}분, 고도 {s.get('min_height') or 0}~{s.get('max_height') or 0}m, "
                    f"오르는 높이 합 약 {s['climb']}m, 가장 가파른 곳 {steep_text(s)}, 난이도 {s['level']}. {s.get('note', '')}",
        }
    for c in checkpoints:
        items[f"cp-{c['id']}"] = {
            "kind": "숙소", "title": f"{c['name']} 근처", "sub": ", ".join(c.get("tags") or []),
            "fact": f"{c['name']} 인증센터({c.get('area', '')}) 근처 숙소: {', '.join(c.get('tags') or [])}. {c.get('stay_note', '')}",
        }
    for p in spots:
        seg = seg_by_id.get(p["segment_id"])
        where = seg_name(seg) if seg else f"{p['segment_id']}구간"
        items[f"spot-{p['id']}"] = {
            "kind": "쉼터", "title": p["name"], "sub": f"{where} · {p['kind']} · 쉬어 가기 약 {p['stay_min']}분",
            "fact": f"쉬어 가기 좋은 곳 \"{p['name']}\"({where} 구간, {p['kind']}, {p['detour']}): {p.get('description', '')} 라이더 한마디: {p.get('rider_tip', '')}",
            "segment_id": p["segment_id"],
        }
    for p in packing:
        items[f"pack-{p['id']}"] = {
            "kind": "준비물", "title": p["name"], "sub": p["category"] + (" · 의외로 놓치기 쉬움" if p.get("surprise") else ""),
            "fact": f"준비물 \"{p['name']}\"({p['category']}): {p.get('why', '')}",
        }
    return items


def facts_text(items: dict[str, dict]) -> str:
    return "\n".join(f"[{k}] {v['fact']}" for k, v in items.items())


def local_answer(question: str, checkpoints: list[dict], segments: list[dict], spots: list[dict], packing: list[dict]) -> dict:
    """AI 없이 질문 낱말로 무엇을 묻는지 짐작해 자료로 답합니다. {answer, refs}"""
    q = re.sub(r"\s+", " ", question)
    total = sum(float(s["km"]) for s in segments)
    cp = next((c for c in checkpoints if c["name"][:2] in q or (c.get("area") and c["area"] in q)), None)
    if cp and re.search(r"숙소|묵|잘 곳|자고|자면|호텔|게스트|예약", q):
        return {"answer": f"{cp['name']} 인증센터 근처는 {', '.join(cp.get('tags') or [])} 숙소가 많아요. {cp.get('stay_note', '')}",
                "refs": [f"cp-{cp['id']}", "section-stay"]}
    if cp:
        s = next((s for s in segments if s["from_checkpoint"] == cp["id"]), None)
        if s:
            return {"answer": f"{cp['name']}에서 출발하는 {seg_name(s)} 구간은 {float(s['km']):g}km, 최고 {s.get('max_height') or 0}m로 '{s['level']}'이에요. {s.get('note', '')}",
                    "refs": [f"seg-{s['id']}", f"cp-{cp['id']}", "section-profile"]}
    if re.search(r"힘들|힘든|경사|오르막|언덕|난이도|가파|높|빡세", q) and segments:
        hard = sorted(segments, key=lambda s: -(s.get("max_height") or 0))[:3]
        h = hard[0]
        return {"answer": f"가장 힘든 곳은 {seg_name(h)} 구간이에요. 최고 {h.get('max_height')}m까지 오르고, 가장 가파른 곳은 {steep_text(h)}이에요. "
                          "나머지는 대부분 해안 평지라 전체적으로는 무리 없는 코스예요.",
                "refs": ["section-profile", *[f"seg-{s['id']}" for s in hard]]}
    if re.search(r"며칠|몇 일|일정|하루|박|\d+\s*일", q) and total:
        m = re.search(r"(\d+)\s*박", q) or re.search(r"(\d+)\s*일", q)
        d = int(m.group(1)) + (1 if m and "박" in m.group(0) else 0) if m else 3
        d = min(max(d, 1), 10)
        return {"answer": f"{d}일에 나누면 하루 평균 약 {round(total / d)}km예요. 평속 20km/h 로 하루 {total / d / 20:.1f}시간쯤 달리는 셈이에요. "
                          "'AI로 일정 짜기' 를 누르면 날마다 어디까지 갈지 정해 드려요.",
                "refs": ["section-days", "section-profile"]}
    if re.search(r"준비|챙|가져|간식|먹을|옷|짐", q):
        surprise = [p for p in packing if p.get("surprise")][:4]
        return {"answer": f"옷 말고도 {', '.join(p['name'] for p in surprise)} 같은 것을 많이 놓쳐요. 해안도로는 그늘과 편의점이 드물어서 먹을 것과 햇빛 가리개가 특히 중요해요.",
                "refs": [*[f"pack-{p['id']}" for p in surprise], "section-packing"][:5]}
    if re.search(r"쉬어|쉼터|해변|폭포|명소|볼거리|구경|사진|카페", q):
        kind = next((k for k in ["해변", "폭포", "오름", "포구", "절벽", "마을"] if k in q), None)
        pick = [p for p in spots if (kind in p["kind"] if kind else p["detour"] == "길가")][:4]
        return {"answer": f"코스를 따라 쉬어 가기 좋은 곳을 골라 봤어요. {', '.join(p['name'] for p in pick)}처럼 길가에서 바로 들를 수 있는 곳은 짧게 쉬기 좋아요.",
                "refs": [f"spot-{p['id']}" for p in pick]}
    if re.search(r"숙소|묵|잘 곳|자고|호텔|게스트", q):
        return {"answer": "인증센터 근처로 찾으면 편해요. 아래 숙소 목록에서 Trip.com 을 누르면 가까운 순으로 나와요.", "refs": ["section-stay"]}
    minutes = sum(s.get("minutes") or 0 for s in segments)
    return {"answer": f"일주는 {total:g}km이고, 평속 20km/h 로 쉬지 않고 달리면 약 {minutes // 60}시간 {minutes % 60}분이에요. 아래 예시처럼 물어보면 더 자세히 알려 드려요.",
            "refs": ["section-days", "section-profile"]}


def answer(question: str, checkpoints: list[dict], segments: list[dict], spots: list[dict], packing: list[dict], *, limit) -> dict:
    """질문 → {answer, refs: [{id, kind, title, sub, segment_id?}], source: ai|local, model, notice}.
    limit: AI 사용량 확인 함수. 한도면 자동 답변 + notice(까닭)."""
    q = question.strip()[:MAX_QUESTION]
    items = build_items(checkpoints, segments, spots, packing)
    local = local_answer(q, checkpoints, segments, spots, packing)
    try:
        got, model = gemini.ask_json(SYSTEM_PROMPT, f"FACTS:\n{facts_text(items)}\n\n질문: {q}", limit=limit)
        text = str(got.get("answer", "")).strip()
        if not text:
            raise gemini.AiUnavailable("empty")
        refs = [str(r) for r in got.get("refs", []) if isinstance(r, (str, int))]
        if not any(r in items for r in refs):
            refs = local["refs"]  # AI 가 관련 항목을 못 고르면 자료로 고른 목록을 붙임
        result = {"answer": text, "refs": refs, "source": "ai", "model": model}
    except gemini.AiUnavailable as e:
        result = {**local, "source": "local", "model": None, "notice": getattr(e, "notice", None)}
    # 있는 항목만, 겹치지 않게, 다섯 개까지 (AI 가 지어낸 id 는 여기서 버려짐)
    ids = list(dict.fromkeys(r for r in result["refs"] if r in items))[:5]
    result["refs"] = [{"id": i, **{k: v for k, v in items[i].items() if k != "fact"}} for i in ids]
    return result
