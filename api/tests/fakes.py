"""테스트용 가짜 DB. repo.SupabaseRepo 와 같은 함수를 메모리 안에서 흉내 냅니다."""


def make_spot(spot_id: int, title: str, category: str, area: str, theme_tags: list[str], indoor: bool) -> dict:
    """필드는 schemas.Spot 과 같습니다."""
    return {
        "id": spot_id,
        "title": title,
        "category": category,
        "area": area,
        "address": f"제주특별자치도 {title}",
        "lat": 33.4,
        "lng": 126.5,
        "image_url": None,
        "image_credit": None,
        "image_source_url": None,
        "overview": f"{title} 소개 글입니다.",
        "one_liner": f"{title} 한 줄 소개입니다.",
        "theme_tags": theme_tags,
        "indoor": indoor,
    }


# 테스트 안에 직접 적은 관광지 12건
SPOTS = [
    make_spot(1, "성산일출봉", "관광지", "동부", ["바다", "오름", "사진"], False),
    make_spot(2, "만장굴", "관광지", "동부", [], True),
    make_spot(3, "협재해수욕장", "관광지", "서부", ["바다", "아이와"], False),
    make_spot(4, "천지연폭포", "관광지", "서귀포시", ["숲", "폭포"], False),
    make_spot(5, "오설록 티뮤지엄", "문화시설", "서부", ["박물관", "카페"], True),
    make_spot(6, "아쿠아플라넷 제주", "문화시설", "동부", ["아이와"], True),
    make_spot(7, "국립제주박물관", "문화시설", "제주시", ["박물관", "체험", "역사", "아이와"], True),
    make_spot(8, "사려니숲길", "관광지", "동부", ["숲"], False),
    make_spot(9, "새별오름", "관광지", "서부", ["오름"], False),
    make_spot(10, "카멜리아힐", "관광지", "서부", ["사진"], False),
    make_spot(11, "동문재래시장", "쇼핑", "제주시", ["시장"], False),
    make_spot(12, "흑돼지거리", "음식점", "제주시", [], False),
]


# ---------------------------------------------------------------- 자전거 일주 (테스트용 작은 코스: 인증센터 3곳 · 구간 3개)
# 필드는 supabase/migrations/003_bike.sql 의 테이블과 같습니다.

BIKE_CHECKPOINTS = [
    {"id": 1, "name": "용두암", "area": "용두암", "lat": 33.51, "lng": 126.51, "kakao_x": 1, "kakao_y": 1, "tags": ["호텔"], "stay_note": "출발점"},
    {"id": 2, "name": "송악산", "area": "송악산", "lat": 33.20, "lng": 126.28, "kakao_x": 2, "kakao_y": 2, "tags": ["맛집"], "stay_note": ""},
    {"id": 3, "name": "법환바당", "area": "법환", "lat": 33.23, "lng": 126.51, "kakao_x": 3, "kakao_y": 3, "tags": ["바다 앞"], "stay_note": ""},
]

BIKE_SEGMENTS = [
    # 평지: 거의 오르내림 없음
    {"id": 1, "from_checkpoint": 1, "to_checkpoint": 2, "km": 20, "kakao_km": 20.0, "minutes": 60, "min_height": 0, "max_height": 12,
     "kcal": 400, "note": "평지", "profile": [5, 6, 5, 7, 6, 5, 8, 6, 5, 12]},
    # 오르막: 10칸 동안 0 → 120m, 한 칸 1km
    {"id": 2, "from_checkpoint": 2, "to_checkpoint": 3, "km": 10, "kakao_km": 10.0, "minutes": 50, "min_height": 0, "max_height": 120,
     "kcal": 300, "note": "오르막", "profile": [0, 10, 20, 30, 40, 60, 80, 100, 110, 120]},
    # 언덕: 최고 50m
    {"id": 3, "from_checkpoint": 3, "to_checkpoint": 1, "km": 10, "kakao_km": 10.0, "minutes": 40, "min_height": 0, "max_height": 50,
     "kcal": 200, "note": "언덕", "profile": [0, 20, 50, 30, 10, 0, 0, 0, 0, 0]},
]

BIKE_SPOTS = [
    {"id": "S001", "segment_id": 1, "name": "이호테우해수욕장", "address": "제주시", "lat": 33.49, "lng": 126.45, "kind": "해변", "detour": "길가",
     "stay_min": 20, "description": "말 등대", "rider_tip": "첫 휴식", "image_url": None, "image_credit": None, "image_source_url": None, "ord": 1},
    {"id": "S002", "segment_id": 2, "name": "산방산", "address": "서귀포시", "lat": 33.24, "lng": 126.31, "kind": "오름·산", "detour": "조금 들어감",
     "stay_min": 20, "description": "바위산", "rider_tip": "오르막 초입", "image_url": None, "image_credit": None, "image_source_url": None, "ord": 2, "featured": True},
    {"id": "S003", "segment_id": 2, "name": "중문색달해수욕장", "address": "서귀포시", "lat": 33.24, "lng": 126.41, "kind": "해변", "detour": "조금 들어감",
     "stay_min": 20, "description": "서핑", "rider_tip": "땀 식히기", "image_url": None, "image_credit": None, "image_source_url": None, "ord": 3},
]

BIKE_PACKING = [
    {"id": 1, "category": "달리면서 먹을 것", "icon": "🍊", "name": "귤 3~4개", "why": "수분과 당", "surprise": True},
    {"id": 2, "category": "달리면서 먹을 것", "icon": "🍊", "name": "물 2병", "why": "편의점이 멀어요", "surprise": False},
    {"id": 3, "category": "작지만 꼭 필요한 것", "icon": "🎒", "name": "지퍼백", "why": "비 올 때", "surprise": True},
]


class FakeRepo:
    def __init__(self):
        self.spots = [dict(spot) for spot in SPOTS]
        self.quota_answer = "ok"   # take_ai_quota 가 돌려줄 답 (테스트에서 'day' 등으로 바꿈)
        self.quota_calls = []      # 누구(who)로 몇 번 셌는지
        # 관리자 주소가 고치고 지우므로 테스트마다 따로 복사해 둡니다 (다른 테스트에 번지지 않게)
        self.bike_checkpoints = [dict(c) for c in BIKE_CHECKPOINTS]
        self.bike_segments = [dict(s) for s in BIKE_SEGMENTS]
        self.bike_spots = [dict(s) for s in BIKE_SPOTS]
        self.bike_packing = [dict(p) for p in BIKE_PACKING]

    # ---------- AI 사용량 ----------
    def take_ai_quota(self, who, per_minute, per_day, total_day):
        self.quota_calls.append(who)
        self.quota_limits = (per_minute, per_day, total_day)
        if self.quota_answer == "error":
            raise RuntimeError("DB 꺼짐")
        return self.quota_answer

    def list_spots(self, filters, after_id=None, limit=21):
        """SupabaseRepo.list_spots 와 같은 조건을 파이썬으로 (q 는 이름·한 줄 소개, 대소문자 무시)."""
        q = (filters.get("q") or "").lower()
        found = [s for s in sorted(self.spots, key=lambda s: s["id"])
                 if (not q or q in f"{s['title']} {s.get('one_liner', '')}".lower())
                 and (not filters.get("theme") or filters["theme"] in s.get("theme_tags", []))
                 and all(filters.get(c) is None or s.get(c) == filters[c] for c in ("area", "category", "indoor"))]
        return [s for s in found if after_id is None or s["id"] > after_id][:limit], len(found)

    def get_spot(self, spot_id):
        return next((s for s in self.spots if s["id"] == spot_id), None)

    # ---------- 자전거 일주 ----------
    def list_checkpoints(self):
        return [dict(c) for c in self.bike_checkpoints]

    def list_segments(self):
        return [dict(s) for s in self.bike_segments]

    def get_segment(self, segment_id):
        return next((dict(s) for s in self.bike_segments if s["id"] == segment_id), None)

    def list_bike_spots(self, segment_id=None, kind=None):
        items = [s for s in self.bike_spots if (segment_id is None or s["segment_id"] == segment_id) and (not kind or s["kind"] == kind)]
        return [dict(s) for s in sorted(items, key=lambda s: s["ord"])]

    def get_bike_spot(self, spot_id):
        return next((dict(s) for s in self.bike_spots if s["id"] == spot_id), None)

    def list_packing(self, surprise=None):
        return [dict(p) for p in self.bike_packing if surprise is None or p["surprise"] == surprise]

    # ---------- 관리자: 추가 · 고치기 · 지우기 ----------
    def _table(self, name):
        return {"bike_spots": self.bike_spots, "bike_packing": self.bike_packing,
                "bike_checkpoints": self.bike_checkpoints, "bike_segments": self.bike_segments}[name]

    def insert_row(self, table, row):
        self._table(table).append(dict(row))
        return dict(row)

    def update_row(self, table, row_id, fields):
        for row in self._table(table):
            if row["id"] == row_id:
                row.update(fields)
                return dict(row)
        return None

    def delete_row(self, table, row_id):
        rows = self._table(table)
        before = len(rows)
        rows[:] = [r for r in rows if r["id"] != row_id]
        return len(rows) < before
