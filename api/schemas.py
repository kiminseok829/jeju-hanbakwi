"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from typing import Literal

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
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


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
    # 숙소 카드 사진 (services/checkpoint_photos.py). 관리자 목록에는 없어서 비워 둘 수 있게
    image_url: str | None = None
    image_credit: str | None = None
    image_source_url: str | None = None
    photo_note: str | None = None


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
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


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
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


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


# ---------------------------------------------------------------- 자전거 AI (질문 · 일정)

class BikeAskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=200)


class BikeAskRef(BaseModel):
    """답과 함께 "이어서 보기" 로 보여 줄 항목. id 로 화면의 어느 곳인지 압니다 (seg-3, cp-4, spot-S004, pack-2, section-…)."""
    id: str
    kind: str
    title: str
    sub: str = ""
    segment_id: int | None = None   # 쉼터면 그 구간 번호 (화면이 그 구간을 펼치게)


class BikeAskResponse(BaseModel):
    answer: str
    refs: list[BikeAskRef] = []
    source: str                       # ai: Gemini 답 · local: AI 없이 자료로 계산한 자동 답변
    model: str | None = None
    notice: str | None = None         # AI 사용량 한도에 걸렸으면 화면에 보여 줄 까닭 (그때 source 는 local)


class BikePlanCurrent(BaseModel):
    to_id: str = Field(max_length=20)
    tip: str = Field(default="", max_length=200)


class BikeChatTurn(BaseModel):
    role: str = Field(max_length=10)  # user · ai
    text: str = Field(max_length=500)


class BikePlanRequest(BaseModel):
    message: str = Field(min_length=1, max_length=300)
    days: int = Field(default=3, ge=1, le=30)
    start: int = Field(default=1, ge=1, le=10, description="출발 인증센터 id")
    current: list[BikePlanCurrent] = Field(default=[], max_length=30)
    history: list[BikeChatTurn] = Field(default=[], max_length=20)
    auto: bool = False                # 화면이 저절로 보낸 말이면 true (처음 열 때·조건을 바꿀 때)


class BikePlanDay(BaseModel):
    day: int
    from_id: str
    from_name: str
    to_id: str
    to_name: str
    km: float
    max_height: int
    level: str
    tip: str = ""
    points: list[list[float]] = []    # 그날 달리는 길 [[위도, 경도], …] (앱 전체 루트 지도가 그림)


class BikePlanResponse(BaseModel):
    reply: str
    summary: str
    notes: list[str] = []
    source: str
    model: str | None = None
    notice: str | None = None         # AI 사용량 한도에 걸렸으면 까닭 (그때 source 는 local, 거리로만 나눔)
    start: int
    trip_name: str
    fine: bool = False                # 쉼터·포구에서도 하루를 끝내는 "세밀한" 목록으로 나눴는지
    days: list[BikePlanDay]


class BikeSpotPick(BikeSpot):
    reason: str = ""                  # 들를 이유 한 줄 (AI, 없으면 라이더 한마디)


class BikeRecommend(BaseModel):
    """구간 추천: 대표 4곳(picks) + 나머지 곳(둘러보기 좋은 순서). 가게는 대표가 되지 않고 언제나 맨 뒤.
    landmark(=picks[0]) 와 more(landmark 를 뺀 나머지) 는 예전 화면·앱을 위해 남긴 칸."""
    segment_id: int
    picks: list[BikeSpotPick] = []
    landmark: BikeSpotPick | None = None
    more: list[BikeSpotPick] = []
    source: str                       # ai · local
    model: str | None = None
    notice: str | None = None         # AI 사용량 한도에 걸렸으면 까닭 (그때 이유는 라이더 한마디·설명)


# ---------------------------------------------------------------- 인증센터 근처 숙소

class NearbyStay(BaseModel):
    name: str
    address: str = ""
    dist_m: int                       # 인증센터에서 곧은 거리(m)
    lat: float
    lng: float
    image_url: str | None = None


class CheckpointStays(BaseModel):
    checkpoint_id: int
    near_count: int                   # near_m(1km) 안의 숙소 수
    nearest_m: int | None = None      # 가장 가까운 숙소까지(m). 반경 안에 없으면 null
    scarce: bool                      # 가까운 숙소가 드묾 (가장 가까운 곳이 1.5km 넘거나 없음)
    items: list[NearbyStay] = []      # 가까운 순 5곳


class BikeStays(BaseModel):
    source: str                       # tourapi · none(키가 없거나 TourAPI 실패)
    radius_m: int
    near_m: int
    items: list[CheckpointStays] = []


class RouteSegment(BaseModel):
    id: int                           # 구간 번호 1~10
    points: list[list[float]]         # [위도, 경도] 약 300m 간격


class RouteLandmark(BaseModel):
    name: str
    kind: str                         # port(포구·항) · peak(오름·산)
    segment_id: int
    lat: float
    lng: float


class BikeRoute(BaseModel):
    source: str
    segments: list[RouteSegment]
    landmarks: list[RouteLandmark] = []


class BikeWind(BaseModel):
    segment_id: int
    from_name: str
    to_name: str
    date: str                         # YYYY-MM-DD
    hours: str                        # 요약한 시간대 (09~18시)
    speed_ms: float                   # 평균 풍속(m/s)
    gust_ms: float | None = None      # 최대 돌풍(m/s). 자료가 없으면 null
    direction_deg: int                # 바람이 불어오는 방향(0=북)
    direction_name: str               # 북동풍 등 8방위
    heading_deg: int                  # 구간 출발 → 도착 직선 방위
    relative: str                     # 맞바람 · 옆바람 · 뒷바람
    strength: str                     # 약한 바람 · 꽤 센 바람 · 강한 바람
    sky: str | None = None            # 맑음 · 구름 · 흐림 · 비 · 눈 (날씨 코드가 없으면 null)
    rain_mm: float | None = None      # 09~18시 강수량 합(mm)
    temp_c: float | None = None       # 09~18시 평균 기온(°C)
    source: str                       # open-meteo-kma · open-meteo(KMA 값이 비어 기본 모델로 받음)


# ---------------------------------------------------------------- 관리자 (/bike/admin)

class AdminLogin(BaseModel):
    username: str = Field(max_length=100)
    password: str = Field(max_length=200)


class AdminToken(BaseModel):
    token: str
    expires_in: int                   # 몇 초 동안 쓸 수 있는지


class AdminOk(BaseModel):
    ok: bool


class BikeSpotIn(BaseModel):
    """관리자가 쉼터를 만들거나 고칠 때 보내는 값 (bike_spots 표의 칸과 같음)."""
    id: str = Field(min_length=1, max_length=20)
    segment_id: int = Field(ge=1, le=10)
    name: str = Field(min_length=1, max_length=100)
    address: str = Field(default="", max_length=200)
    lat: float | None = Field(default=None, ge=33.0, le=34.0)    # 제주 안쪽만
    lng: float | None = Field(default=None, ge=126.0, le=127.0)
    kind: str = Field(min_length=1, max_length=20)
    detour: str = Field(min_length=1, max_length=20)
    stay_min: int = Field(default=20, ge=0, le=600)
    description: str = Field(default="", max_length=1000)
    rider_tip: str = Field(default="", max_length=300)
    image_url: str | None = Field(default=None, max_length=500)
    image_credit: str | None = Field(default=None, max_length=200)
    image_source_url: str | None = Field(default=None, max_length=500)
    ord: int = Field(default=0, ge=0, le=999)
    featured: bool = False


class AdminSpot(BikeSpotIn):
    pass


class AdminSpotList(BaseModel):
    items: list[AdminSpot]
    total: int
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


class PackingIn(BaseModel):
    id: int = Field(ge=1, le=999)
    category: str = Field(min_length=1, max_length=50)
    icon: str = Field(default="", max_length=10)
    name: str = Field(min_length=1, max_length=100)
    why: str = Field(default="", max_length=300)
    surprise: bool = False


class CheckpointEdit(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    area: str = Field(min_length=1, max_length=50)
    lat: float = Field(ge=33.0, le=34.0)
    lng: float = Field(ge=126.0, le=127.0)
    tags: list[str] = Field(default=[], max_length=10)
    stay_note: str = Field(default="", max_length=300)


class CheckpointList(BaseModel):
    items: list[Checkpoint]
    total: int
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


class SegmentEdit(BaseModel):
    km: float = Field(gt=0, le=100)
    kakao_km: float | None = Field(default=None, gt=0, le=100)
    minutes: int | None = Field(default=None, ge=0, le=1000)
    kcal: int | None = Field(default=None, ge=0, le=10000)
    note: str = Field(default="", max_length=300)


class AdminSegment(SegmentEdit):
    id: int
    from_checkpoint: int
    to_checkpoint: int
    from_name: str = ""
    to_name: str = ""


class AdminSegmentList(BaseModel):
    items: list[AdminSegment]
    total: int
    next_cursor: str | None = None   # 다음 쪽 커서. None 이면 마지막 쪽


# ---------------------------------------------------------------- 관리자 AI 에게 시키기

class AdminAiTurn(BaseModel):
    role: Literal["user", "ai"]
    text: str = Field(max_length=500)


class AdminAiAsk(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    history: list[AdminAiTurn] = Field(default=[], max_length=20)       # 이어 말하기: 앞 대화
    draft: list["AdminAiChange"] = Field(default=[], max_length=50)     # 이어 말하기: 지금 미리보기 초안


class AdminAiChange(BaseModel):
    """바꿀 것 한 줄. before/after 는 바뀌는 칸만 (추가는 after 전부, 지우기는 before 전부)."""
    op: Literal["add", "update", "delete"]
    table: Literal["packing", "spots"]
    id: int | str
    before: dict | None = None
    after: dict | None = None
    reason: str = ""
    name: str = ""


class AdminAiPlan(BaseModel):
    reply: str = ""      # AI 가 관리자에게 하는 답 (대화 기록에 쌓음)
    summary: str
    changes: list[AdminAiChange]
    skipped: list[str]
    model: str | None = None


class AdminAiApply(BaseModel):
    changes: list[AdminAiChange] = Field(max_length=50)


class AdminAiApplied(BaseModel):
    applied: int
    skipped: list[str]
