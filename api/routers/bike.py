"""자전거 일주 주소 (my-jeju 주제). 누구나 볼 수 있습니다. 자세한 약속은 docs/api.md "자전거 일주".

주소는 받아서 넘기고 돌려주기만 합니다. 계산은 services/bike.py, DB 는 repo.py 가 맡습니다.
"""

from fastapi import APIRouter, Depends, HTTPException, Query

from repo import get_repo
from schemas import (
    BikeAskRequest, BikeAskResponse, BikePlanRequest, BikePlanResponse,
    BikeSpot, BikeSpotList, BikeSummary, Checkpoint, PackingList, Segment, SegmentDetail,
)
from services import bike_ask, bike_plan_ai
from services.bike import build_segment, summarize

router = APIRouter(prefix="/bike", tags=["자전거 일주"])


def _segments(repo) -> list[dict]:
    names = {c["id"]: c["name"] for c in repo.list_checkpoints()}
    return [build_segment(row, names) for row in repo.list_segments()]


@router.get("/summary", response_model=BikeSummary)
def summary(repo=Depends(get_repo)):
    return summarize(_segments(repo), len(repo.list_checkpoints()))


@router.get("/checkpoints", response_model=list[Checkpoint])
def checkpoints(repo=Depends(get_repo)):
    return repo.list_checkpoints()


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


@router.get("/spots", response_model=BikeSpotList)
def spots(
    segment: int | None = Query(default=None, ge=1, le=10, description="구간 번호(1~10)"),
    kind: str | None = Query(default=None, max_length=10, description="분류 (예: 해변)"),
    repo=Depends(get_repo),
):
    items = repo.list_bike_spots(segment_id=segment, kind=kind)
    return {"items": items, "total": len(items)}


@router.get("/spots/{spot_id}", response_model=BikeSpot)
def spot_detail(spot_id: str, repo=Depends(get_repo)):
    spot = repo.get_bike_spot(spot_id)
    if spot is None:
        raise HTTPException(status_code=404, detail="쉬어 가기 좋은 곳을 찾을 수 없습니다.")
    return spot


@router.get("/packing", response_model=PackingList)
def packing(surprise: bool | None = Query(default=None, description="true 면 의외로 놓치기 쉬운 것만"), repo=Depends(get_repo)):
    items = repo.list_packing(surprise=surprise)
    return {"items": items, "total": len(items)}


# ---------------------------------------------------------------- AI (키는 서버에만. 없으면 자동 답변)

@router.post("/ask", response_model=BikeAskResponse)
def ask(body: BikeAskRequest, repo=Depends(get_repo)):
    """자전거 일주 질문 → 짧은 답 + 이어서 볼 항목. 사이트 자료는 서버가 DB 에서 모읍니다."""
    return bike_ask.answer(
        body.question, repo.list_checkpoints(), _segments(repo), repo.list_bike_spots(), repo.list_packing(),
    )


@router.post("/plan", response_model=BikePlanResponse)
def plan(body: BikePlanRequest, repo=Depends(get_repo)):
    """AI 일정: 대화로 받은 말에 맞춰 날마다 어디까지 갈지 나누고 한마디를 붙입니다."""
    return bike_plan_ai.make_plan(body.model_dump(), repo.list_checkpoints(), _segments(repo))
