"""관리자 화면의 찾기. 자전거 자료는 수십 줄뿐이라 DB 에 검색 질의를 따로 만들지 않고 받아 온 목록에서 거릅니다.
(검색어를 DB 질의에 넣지 않으므로 검색어로 질의를 바꿀 걱정도 없습니다)
"""

# 자료마다 어느 칸에서 찾을지
SEARCH_FIELDS = {
    "spots": ("name", "address", "kind", "description", "rider_tip"),
    "packing": ("name", "category", "why"),
    "checkpoints": ("name", "area", "stay_note"),
    "segments": ("from_name", "to_name", "note"),
}


def search(items: list[dict], q: str | None, kind: str) -> dict:
    """q 가 칸 중 하나에 들어 있는 것만 (대소문자 무시). q 가 비면 전부. → {items, total}"""
    words = (q or "").strip().lower()
    if words:
        fields = SEARCH_FIELDS[kind]
        items = [it for it in items if any(words in str(it.get(f) or "").lower() for f in fields)]
    return {"items": items, "total": len(items)}


def with_names(segments: list[dict], checkpoints: list[dict]) -> list[dict]:
    """구간 줄에 출발·도착 인증센터 이름을 붙임 (관리자가 번호만 보고는 어느 구간인지 모르니까)."""
    names = {c["id"]: c["name"] for c in checkpoints}
    return [{**s, "from_name": names.get(s["from_checkpoint"], ""), "to_name": names.get(s["to_checkpoint"], "")}
            for s in segments]
