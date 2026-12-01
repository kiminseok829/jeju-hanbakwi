"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from pydantic import BaseModel, Field


class Spot(BaseModel):
    id: int
    title: str
    category: str
    area: str
    address: str = ""
    lat: float | None = None
    lng: float | None = None
    image_url: str | None = None
    image_credit: str | None = None       # 사진 출처 표시 (저작자 · 라이선스)
    image_source_url: str | None = None   # 사진 원본 설명 쪽 주소
    overview: str = ""
    one_liner: str = ""
    theme_tags: list[str] = []
    indoor: bool = False


class SpotList(BaseModel):
    items: list[Spot]
    total: int
    page: int
    size: int


class Meta(BaseModel):
    themes: list[str]
    areas: list[str]
    categories: list[str]


# ---------------------------------------------------------------- 자전거 일주 (docs/api.md "자전거 일주")

class Checkpoint(BaseModel):
    id: int
    name: str
    area: str
    lat: float
    lng: float
    tags: list[str] = []
    stay_note: str = ""


class Steepest(BaseModel):
    from_km: float
    to_km: float
    rise: int
    grade: float


class Segment(BaseModel):
    id: int
    from_name: str
    to_name: str
    km: float
    kakao_km: float | None = None
    minutes: int | None = None
    min_height: int | None = None
    max_height: int | None = None
    kcal: int | None = None
    note: str = ""
    profile: list[int] = []
    level: str                       # 평지 · 언덕 · 오르막 (서버가 계산)
    climb: int                       # 오르는 높이 합(m) (서버가 계산)
    steepest: Steepest | None = None


class BikeSpot(BaseModel):
    id: str
    segment_id: int
    name: str
    address: str = ""
    lat: float | None = None
    lng: float | None = None
    kind: str
    detour: str
    stay_min: int
    description: str = ""
    rider_tip: str = ""
    image_url: str | None = None
    image_credit: str | None = None
    image_source_url: str | None = None
    featured: bool = False           # 구간 대표 쉼터 (화면에서 크게 보여 줌)


class SegmentDetail(Segment):
    spots: list[BikeSpot] = []


class BikeSpotList(BaseModel):
    items: list[BikeSpot]
    total: int


class PackingItem(BaseModel):
    id: int
    category: str
    icon: str = ""
    name: str
    why: str = ""
    surprise: bool = False


class PackingList(BaseModel):
    items: list[PackingItem]
    total: int


class Highest(BaseModel):
    segment_id: int
    max_height: int


class BikeSummary(BaseModel):
    total_km: float
    checkpoints: int
    segments: int
    highest: Highest | None = None
    total_climb: int
    flat_km: float
    flat_percent: int
    riding_minutes: int
