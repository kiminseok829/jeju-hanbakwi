"""자전거 일주 주소 (my-jeju 주제). 누구나 볼 수 있습니다. 자세한 약속은 docs/api.md "자전거 일주".

주소는 받아서 넘기고 돌려주기만 합니다. 계산은 services/bike.py, DB 는 repo.py 가 맡습니다.
"""

import random

from fastapi import APIRouter, Depends, HTTPException, Query

from deps import get_ai_limit
from repo import get_repo
from schemas import (
    BikeAskRequest, BikeAskResponse, BikePlanRequest, BikePlanResponse, BikeRecommend, BikeRoute, BikeStays, BikeWind,
    BikeSpot, BikeSpotList, BikeSummary, Checkpoint, PackingList, Segment, SegmentDetail,
)
from services import bike_ask, bike_plan_ai, bike_route, bike_spots_ai, bike_stays, bike_wind
from services.bike import build_segment, summarize
from services.checkpoint_photos import with_photo
from services.paging import MAX_LIMIT, page, spot_key

router = APIRouter(prefix="/bike", tags=["자전거 일주"])


def _segments(repo) -> list[dict]:
    names = {c["id"]: c["name"] for c in repo.list_checkpoints()}
    return [build_segment(row, names) for row in repo.list_segments()]


@router.get("/summary", response_model=BikeSummary)
def summary(repo=Depends(get_repo)):
    return summarize(_segments(repo), len(repo.list_checkpoints()))


@router.get("/checkpoints", response_model=list[Checkpoint])
def checkpoints(repo=Depends(get_repo)):
    return [with_photo(c) for c in repo.list_checkpoints()]


@router.get("/segments", response_model=list[Segment])
def segments(repo=Depends(get_repo)):
    return _segments(repo)


@router.get("/segments/{segment_id}", response_model=SegmentDetail)
def segment_detail(segment_id: int, repo=Depends(get_repo)):
    row = repo.get_segment(segment_id)
    if row is None:
        raise HTTPException(status_code=404, detail="구간을 찾을 수 없습니다.")
    names = {c["id"]: c["name"] for c in repo.list_checkpoints()}
    return {**build_segment(row, names), "spots": repo.list_bike_spots(segment_id=segment_id)}


@router.get("/segments/{segment_id}/recommend", response_model=BikeRecommend)
def recommend(
    segment_id: int,
    exclude: str | None = Query(default=None, max_length=200, description="방금 본 대표 곳 id 들, 쉼표로 구분 (다른 곳 추천받기)"),
    repo=Depends(get_repo),
    limit=Depends(get_ai_limit),
):
    """구간의 쉬어 갈 곳: AI 가 대표 4곳과 들를 이유, 나머지 곳의 순서를 정함 (AI 를 못 쓰면 무작위)."""
    row = repo.get_segment(segment_id)
    if row is None:
        raise HTTPException(status_code=404, detail="구간을 찾을 수 없습니다.")
    names = {c["id"]: c["name"] for c in repo.list_checkpoints()}
    seg = build_segment(row, names)
    picked = bike_spots_ai.recommend(f"{seg['from_name']} → {seg['to_name']}", repo.list_bike_spots(segment_id=segment_id),
                                     random.Random(), set(filter(None, (exclude or "").split(","))), limit=limit)
    return {"segment_id": segment_id, **picked}


@router.get("/spots", response_model=BikeSpotList)
def spots(
    segment: int | None = Query(default=None, ge=1, le=10, description="구간 번호(1~10)"),
    kind: str | None = Query(default=None, max_length=10, description="분류 (예: 해변)"),
    limit: int | None = Query(default=None, ge=1, le=MAX_LIMIT, description="한 번에 받을 개수. 주면 커서로 나눠 받음"),
    cursor: str | None = Query(default=None, max_length=200, description="앞 응답의 next_cursor"),
    repo=Depends(get_repo),
):
    return page(repo.list_bike_spots(segment_id=segment, kind=kind), limit, cursor, spot_key)


@router.get("/spots/{spot_id}", response_model=BikeSpot)
def spot_detail(spot_id: str, repo=Depends(get_repo)):
    spot = repo.get_bike_spot(spot_id)
    if spot is None:
        raise HTTPException(status_code=404, detail="쉬어 가기 좋은 곳을 찾을 수 없습니다.")
    return spot


@router.get("/stays", response_model=BikeStays)
def stays(repo=Depends(get_repo)):
    """인증센터마다 근처 숙소(TourAPI 등록 숙소, 가까운 순)와 1km 안 숙소 수·가장 가까운 거리."""
    return bike_stays.nearby_stays(repo.list_checkpoints())


@router.get("/route", response_model=BikeRoute)
def route():
    return bike_route.load()


@router.get("/wind", response_model=BikeWind)
def wind(
    segment_id: int = Query(description="구간 번호"),
    date: str = Query(max_length=10, description="YYYY-MM-DD (오늘 ~ 6일 뒤)"),
    repo=Depends(get_repo),
):
    """고른 날·고른 구간의 낮(09~18시) 바람과 맞바람·옆바람·뒷바람. 계산은 services/bike_wind.py."""
    try:
        day = bike_wind.parse_date(date)
    except ValueError:
        raise HTTPException(status_code=400, detail="날짜는 YYYY-MM-DD 로 보내 주세요.")
    seg = repo.get_segment(segment_id)
    if seg is None:
        raise HTTPException(status_code=404, detail="구간을 찾을 수 없습니다.")
    cps = {c["id"]: c for c in repo.list_checkpoints()}
    try:
        return bike_wind.segment_wind(seg, cps[seg["from_checkpoint"]], cps[seg["to_checkpoint"]], day)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:  # 날씨 서비스 실패. 화면은 멈추지 않고 안내 글을 보여 줌
        print(f"[Open-Meteo] 실패: {type(e).__name__}", flush=True)
        raise HTTPException(status_code=503, detail="날씨 서비스를 불러오지 못했습니다.")


@router.get("/packing", response_model=PackingList)
def packing(surprise: bool | None = Query(default=None, description="true 면 의외로 놓치기 쉬운 것만"), repo=Depends(get_repo)):
    items = repo.list_packing(surprise=surprise)
    return {"items": items, "total": len(items)}


# ---------------------------------------------------------------- AI (키는 서버에만. 없으면 자동 답변)

@router.post("/ask", response_model=BikeAskResponse)
def ask(body: BikeAskRequest, repo=Depends(get_repo), limit=Depends(get_ai_limit)):
    """자전거 일주 질문 → 짧은 답 + 이어서 볼 항목. 사이트 자료는 서버가 DB 에서 모읍니다."""
    return bike_ask.answer(
        body.question, repo.list_checkpoints(), _segments(repo), repo.list_bike_spots(), repo.list_packing(), limit=limit,
    )


@router.post("/plan", response_model=BikePlanResponse)
def plan(body: BikePlanRequest, repo=Depends(get_repo), limit=Depends(get_ai_limit)):
    """AI 일정: 대화로 받은 말에 맞춰 날마다 어디까지 갈지 나누고 한마디를 붙입니다."""
    road = bike_route.load()  # 길·포구가 있어야 쉼터·포구에서도 하루를 끝낼 수 있음
    return bike_plan_ai.make_plan(
        body.model_dump(), repo.list_checkpoints(), _segments(repo), limit=limit,
        route={s["id"]: s["points"] for s in road["segments"]}, spots=repo.list_bike_spots(), landmarks=road["landmarks"],
    )
