"""관리자 주소 (bike/admin.html 이 부름). 자세한 약속은 docs/api.md "관리자".

로그인 말고는 모두 require_admin 을 지나야 합니다. 화면에서 메뉴를 숨겨도 주소는 누구나 부를 수 있기 때문입니다.
주소는 받아서 넘기고 돌려주기만 합니다. 찾기는 services/bike_admin.py, 토큰은 services/admin_auth.py, DB 는 repo.py.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from deps import get_admin_ai_limit, require_admin
from repo import get_repo
from schemas import (
    AdminAiApplied, AdminAiApply, AdminAiAsk, AdminAiPlan, AdminLogin, AdminOk, AdminSegment, AdminSegmentList, AdminSpot, AdminSpotList, AdminToken,
    BikeSpotIn, Checkpoint, CheckpointEdit, CheckpointList, PackingIn, PackingItem, PackingList, SegmentEdit,
)
from services import admin_ai, admin_auth, bike_admin, gemini
from services.paging import MAX_LIMIT, id_key, page, spot_key

router = APIRouter(prefix="/bike/admin", tags=["관리자"])
guarded = APIRouter(dependencies=[Depends(require_admin)])

Q = Query(default=None, max_length=50, description="찾을 글자")
# 관리자 목록은 늘 나눠 받음 (쉼터가 수백 곳이라 한 번에 그리면 화면이 길어짐)
LIMIT = Query(default=20, ge=1, le=MAX_LIMIT, description="한 번에 받을 개수")
CURSOR = Query(default=None, max_length=200, description="앞 응답의 next_cursor")
NOT_FOUND = "찾을 수 없습니다."


@router.post("/login", response_model=AdminToken)
def login(body: AdminLogin):
    if not admin_auth.enabled():
        raise HTTPException(status_code=503, detail="관리자 계정이 설정되지 않았습니다. (api/.env)")
    if not admin_auth.check_login(body.username, body.password):
        raise HTTPException(status_code=401, detail="아이디 또는 비밀번호가 틀렸습니다.")
    return {"token": admin_auth.make_token(), "expires_in": admin_auth.TOKEN_SECONDS}


@guarded.get("/me", response_model=AdminOk)
def me():
    return {"ok": True}


# ---------------------------------------------------------------- 쉼터

@guarded.get("/spots", response_model=AdminSpotList)
def list_spots(q: str | None = Q, segment: int | None = Query(default=None, ge=1, le=10),
               limit: int = LIMIT, cursor: str | None = CURSOR, repo=Depends(get_repo)):
    return page(bike_admin.search(repo.list_bike_spots(segment_id=segment), q, "spots"), limit, cursor, spot_key)


@guarded.post("/spots", response_model=AdminSpot, status_code=201)
def create_spot(body: BikeSpotIn, repo=Depends(get_repo)):
    if repo.get_bike_spot(body.id) is not None:
        raise HTTPException(status_code=409, detail="같은 id 의 쉼터가 이미 있습니다.")
    return repo.insert_row("bike_spots", body.model_dump())


@guarded.put("/spots/{spot_id}", response_model=AdminSpot)
def update_spot(spot_id: str, body: BikeSpotIn, repo=Depends(get_repo)):
    row = repo.update_row("bike_spots", spot_id, body.model_dump(exclude={"id"}))  # id 는 바꾸지 않음
    if row is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return row


@guarded.delete("/spots/{spot_id}", status_code=204)
def delete_spot(spot_id: str, repo=Depends(get_repo)):
    if not repo.delete_row("bike_spots", spot_id):
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return Response(status_code=204)


# ---------------------------------------------------------------- 준비물

@guarded.get("/packing", response_model=PackingList)
def list_packing(q: str | None = Q, limit: int = LIMIT, cursor: str | None = CURSOR, repo=Depends(get_repo)):
    return page(bike_admin.search(repo.list_packing(), q, "packing"), limit, cursor, id_key)


@guarded.post("/packing", response_model=PackingItem, status_code=201)
def create_packing(body: PackingIn, repo=Depends(get_repo)):
    if any(p["id"] == body.id for p in repo.list_packing()):
        raise HTTPException(status_code=409, detail="같은 번호의 준비물이 이미 있습니다.")
    return repo.insert_row("bike_packing", body.model_dump())


@guarded.put("/packing/{item_id}", response_model=PackingItem)
def update_packing(item_id: int, body: PackingIn, repo=Depends(get_repo)):
    row = repo.update_row("bike_packing", item_id, body.model_dump(exclude={"id"}))
    if row is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return row


@guarded.delete("/packing/{item_id}", status_code=204)
def delete_packing(item_id: int, repo=Depends(get_repo)):
    if not repo.delete_row("bike_packing", item_id):
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return Response(status_code=204)


# ---------------------------------------------------------------- 인증센터 · 구간 (서로 이어져 있어 고치기만)

@guarded.get("/checkpoints", response_model=CheckpointList)
def list_checkpoints(q: str | None = Q, limit: int = LIMIT, cursor: str | None = CURSOR, repo=Depends(get_repo)):
    return page(bike_admin.search(repo.list_checkpoints(), q, "checkpoints"), limit, cursor, id_key)


@guarded.put("/checkpoints/{checkpoint_id}", response_model=Checkpoint)
def update_checkpoint(checkpoint_id: int, body: CheckpointEdit, repo=Depends(get_repo)):
    row = repo.update_row("bike_checkpoints", checkpoint_id, body.model_dump())
    if row is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return row


@guarded.get("/segments", response_model=AdminSegmentList)
def list_segments(q: str | None = Q, limit: int = LIMIT, cursor: str | None = CURSOR, repo=Depends(get_repo)):
    named = bike_admin.with_names(repo.list_segments(), repo.list_checkpoints())
    return page(bike_admin.search(named, q, "segments"), limit, cursor, id_key)


@guarded.put("/segments/{segment_id}", response_model=AdminSegment)
def update_segment(segment_id: int, body: SegmentEdit, repo=Depends(get_repo)):
    row = repo.update_row("bike_segments", segment_id, body.model_dump())
    if row is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return bike_admin.with_names([row], repo.list_checkpoints())[0]


# ---------------------------------------------------------------- AI 에게 시키기 (제안 → 관리자가 골라 적용)

@guarded.post("/ai/plan", response_model=AdminAiPlan)
def ai_plan(body: AdminAiAsk, repo=Depends(get_repo), limit=Depends(get_admin_ai_limit)):  # 방문자와 따로 셈
    try:
        return admin_ai.plan(body.message, repo.list_packing(), repo.list_bike_spots(), limit=limit,
                             history=[h.model_dump() for h in body.history], draft=[d.model_dump() for d in body.draft])
    except gemini.AiLimited as e:
        raise HTTPException(status_code=429, detail=e.notice) from e
    except gemini.AiUnavailable as e:
        raise HTTPException(status_code=503, detail="AI 가 지금 답하지 못해요. 잠시 뒤 다시 해 주세요.") from e


@guarded.post("/ai/apply", response_model=AdminAiApplied)
def ai_apply(body: AdminAiApply, repo=Depends(get_repo)):
    return admin_ai.apply(repo, [c.model_dump() for c in body.changes])


router.include_router(guarded)
