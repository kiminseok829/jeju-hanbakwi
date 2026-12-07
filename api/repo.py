"""DB(Supabase)에 묻고 답을 받아 오는 곳. (저장소 패턴)

서버의 다른 파일은 DB 를 직접 만지지 않고 여기 있는 함수만 부릅니다.
=> DB 가 바뀌어도 이 파일만 고치면 되고, 테스트에서는 가짜(tests/fakes.py)로 바꿔 끼울 수 있습니다.

다른 파일이 기대하는 함수는 아래가 전부입니다. 가짜 DB 도 이 이름과 모양만 맞추면 됩니다.
  list_spots(filters, after_id, limit) → (id 가 after_id 다음인 목록, 조건에 맞는 전체 개수)
  get_spot(spot_id) → 한 곳 또는 None
  자전거 일주 (my-jeju 주제)
  list_checkpoints() → 인증센터 목록 (id 순)
  list_segments() → 구간 목록 (id 순)
  get_segment(segment_id) → 구간 하나 또는 None
  list_bike_spots(segment_id=None, kind=None) → 쉬어 가기 좋은 곳 목록
  get_bike_spot(spot_id) → 한 곳 또는 None
  list_packing(surprise=None) → 준비물 목록 (id 순)
  관리자 (자전거 표 4개만)
  insert_row(table, row) → 만든 줄
  update_row(table, row_id, fields) → 고친 줄 또는 None(없음)
  delete_row(table, row_id) → 지웠으면 True
  AI 사용량
  take_ai_quota(who, per_minute, per_day, total_day) → 'ok' · 'minute' · 'day' · 'total'
"""

from functools import lru_cache

from supabase import Client, create_client

from config import settings


@lru_cache
def get_client() -> Client:
    """Supabase 연결은 한 번만 만들어 계속 씁니다."""
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError("api/.env 에 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 넣어 주세요.")
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


class SupabaseRepo:
    def __init__(self, client: Client):
        self.db = client

    # ---------- 관광지 ----------
    def _spot_filters(self, query, f: dict):
        if f.get("q"):
            # or 조건 글자에 쉼표·괄호가 들어가면 조건이 깨지므로 services/spot_search.clean_q 를 거친 글자만 옴
            query = query.or_(f"title.ilike.*{f['q']}*,one_liner.ilike.*{f['q']}*")
        if f.get("theme"):
            query = query.contains("theme_tags", [f["theme"]])
        for col in ("area", "category", "indoor"):
            if f.get(col) is not None:
                query = query.eq(col, f[col])
        return query

    def list_spots(self, filters: dict, after_id: int | None = None, limit: int = 21):
        """조건에 맞는 관광지를 id 순서로, after_id 다음부터 limit 줄 (커서 방식). → (목록, 조건에 맞는 전체 개수)
        쪽 번호(range) 대신 id > after_id 로 자르면 앞쪽을 세어 건너뛰지 않아 뒤쪽도 빠릅니다."""
        query = self._spot_filters(self.db.table("spots").select("*"), filters)
        if after_id is not None:
            query = query.gt("id", after_id)
        rows = query.order("id").limit(limit).execute().data
        count = self._spot_filters(self.db.table("spots").select("id", count="exact"), filters).limit(1).execute()
        return rows, count.count or 0

    def get_spot(self, spot_id: int):
        result = self.db.table("spots").select("*").eq("id", spot_id).limit(1).execute()
        return result.data[0] if result.data else None

    # ---------- 자전거 일주 ----------
    def list_checkpoints(self):
        return self.db.table("bike_checkpoints").select("*").order("id").execute().data

    def list_segments(self):
        return self.db.table("bike_segments").select("*").order("id").execute().data

    def get_segment(self, segment_id: int):
        result = self.db.table("bike_segments").select("*").eq("id", segment_id).limit(1).execute()
        return result.data[0] if result.data else None

    def list_bike_spots(self, segment_id: int | None = None, kind: str | None = None):
        query = self.db.table("bike_spots").select("*")
        if segment_id is not None:
            query = query.eq("segment_id", segment_id)
        if kind:
            query = query.eq("kind", kind)  # 값으로만 비교하므로 검색어로 질의를 바꿀 수 없음
        return query.order("ord").execute().data  # 길에서 만나는 순서

    def get_bike_spot(self, spot_id: str):
        result = self.db.table("bike_spots").select("*").eq("id", spot_id).limit(1).execute()
        return result.data[0] if result.data else None

    def list_packing(self, surprise: bool | None = None):
        query = self.db.table("bike_packing").select("*")
        if surprise is not None:
            query = query.eq("surprise", surprise)
        return query.order("id").execute().data

    # ---------- 관리자: 추가 · 고치기 · 지우기 ----------
    # 표 이름을 밖에서 받으므로 정해 둔 표만 허락합니다 (관광지·사용자 표는 관리자 화면이 건드리지 않음)
    ADMIN_TABLES = {"bike_spots", "bike_packing", "bike_checkpoints", "bike_segments"}

    def _admin_table(self, table: str):
        if table not in self.ADMIN_TABLES:
            raise ValueError(f"관리자가 고칠 수 없는 표: {table}")
        return self.db.table(table)

    def insert_row(self, table: str, row: dict):
        return self._admin_table(table).insert(row).execute().data[0]

    def update_row(self, table: str, row_id, fields: dict):
        data = self._admin_table(table).update(fields).eq("id", row_id).execute().data
        return data[0] if data else None

    def delete_row(self, table: str, row_id) -> bool:
        return bool(self._admin_table(table).delete().eq("id", row_id).execute().data)

    # ---------- AI 사용량 ----------
    def take_ai_quota(self, who: str, per_minute: int, per_day: int, total_day: int) -> str:
        """AI 를 한 번 쓴다고 DB 에 적고, 한도 안인지 답을 받습니다. (supabase/migrations/005_ai_usage.sql 의 ai_take)"""
        params = {"who": who, "per_minute": per_minute, "per_day": per_day, "total_day": total_day}
        return self.db.rpc("ai_take", params).execute().data


def get_repo() -> SupabaseRepo:
    return SupabaseRepo(get_client())
