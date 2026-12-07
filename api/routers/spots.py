"""관광지 주소: 선택지, 목록(찾기 + 커서로 나눠 받기), 상세. 누구나 볼 수 있습니다."""

from fastapi import APIRouter, Depends, HTTPException, Query

from constants import AREAS, CATEGORIES, THEMES
from repo import get_repo
from schemas import Meta, Spot, SpotList
from services import spot_search
from services.paging import MAX_LIMIT, page_db

router = APIRouter(tags=["관광지"])


@router.get("/meta", response_model=Meta)
def meta():
    return {"themes": THEMES, "areas": AREAS, "categories": CATEGORIES}


@router.get("/spots", response_model=SpotList)
def list_spots(
    q: str | None = Query(default=None, max_length=30, description="이름·한 줄 소개에서 찾기"),
    theme: str | None = Query(default=None, description="테마 태그 하나"),
    area: str | None = Query(default=None, description="지역"),
    category: str | None = Query(default=None, description="분류"),
    indoor: bool | None = Query(default=None, description="true 실내 / false 실외"),
    limit: int = Query(default=20, ge=1, le=MAX_LIMIT, description="한 번에 받을 개수"),
    cursor: str | None = Query(default=None, max_length=200, description="앞 응답의 next_cursor"),
    repo=Depends(get_repo),
):
    found = spot_search.filters(q, theme, area, category, indoor)
    return page_db(lambda after, n: repo.list_spots(found, after, n), limit, cursor)


@router.get("/spots/{spot_id}", response_model=Spot)
def get_spot(spot_id: int, repo=Depends(get_repo)):
    spot = repo.get_spot(spot_id)
    if spot is None:
        raise HTTPException(status_code=404, detail="관광지를 찾을 수 없습니다.")
    return spot
