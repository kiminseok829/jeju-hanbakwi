"""관리자 /bike/admin — 로그인, 서버가 막는지(401·403), 쉼터·준비물 추가·고치기·지우기, 인증센터·구간 고치기, 찾기."""

import pytest

from config import settings
from services import admin_auth

USER, PASSWORD = "jeju-admin", "test-only-password-1234"  # 테스트용 값 (진짜 계정 아님)


@pytest.fixture
def admin_on(monkeypatch):
    monkeypatch.setattr(settings, "admin_username", USER)
    monkeypatch.setattr(settings, "admin_password", PASSWORD)


@pytest.fixture
def auth(client, admin_on):
    token = client.post("/bike/admin/login", json={"username": USER, "password": PASSWORD}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


NEW_SPOT = {"id": "S900", "segment_id": 1, "name": "새 쉼터", "address": "제주시 애월", "lat": 33.4, "lng": 126.3,
            "kind": "포구", "detour": "길가", "stay_min": 15, "description": "조용한 포구", "rider_tip": "", "ord": 9}


# ---------------------------------------------------------------- 로그인 · 토큰

def test_토큰은_기한과_비밀번호에_묶인다(admin_on, monkeypatch):
    token = admin_auth.make_token(now=1000)
    assert admin_auth.verify_token(token, now=1000 + 60)
    assert not admin_auth.verify_token(token, now=1000 + admin_auth.TOKEN_SECONDS + 1)  # 기한 지남
    assert not admin_auth.verify_token(token + "x", now=1000)                           # 고친 토큰
    assert not admin_auth.verify_token("엉터리", now=1000)
    monkeypatch.setattr(settings, "admin_password", "바뀐-비밀번호")
    assert not admin_auth.verify_token(token, now=1000 + 60)                             # 비밀번호를 바꾸면 무효


def test_로그인_성공과_실패(client, admin_on):
    ok = client.post("/bike/admin/login", json={"username": USER, "password": PASSWORD})
    assert ok.status_code == 200 and ok.json()["token"] and ok.json()["expires_in"] == admin_auth.TOKEN_SECONDS
    assert client.post("/bike/admin/login", json={"username": USER, "password": "틀림"}).status_code == 401
    assert client.post("/bike/admin/login", json={"username": "남", "password": PASSWORD}).status_code == 401


def test_관리자_계정이_비어_있으면_로그인_503(client):
    assert client.post("/bike/admin/login", json={"username": "", "password": ""}).status_code == 503


@pytest.mark.parametrize("method, path", [
    ("get", "/bike/admin/me"), ("get", "/bike/admin/spots"), ("post", "/bike/admin/spots"),
    ("put", "/bike/admin/spots/S001"), ("delete", "/bike/admin/spots/S001"),
    ("get", "/bike/admin/packing"), ("delete", "/bike/admin/packing/1"),
    ("get", "/bike/admin/checkpoints"), ("put", "/bike/admin/checkpoints/1"),
    ("get", "/bike/admin/segments"), ("put", "/bike/admin/segments/1"),
])
def test_토큰이_없으면_401_틀리면_403(client, admin_on, method, path):
    assert getattr(client, method)(path).status_code == 401
    assert getattr(client, method)(path, headers={"Authorization": "Bearer not-a-real-token"}).status_code == 403


def test_토큰_확인(client, auth):
    assert client.get("/bike/admin/me", headers=auth).json() == {"ok": True}


# ---------------------------------------------------------------- 쉼터

def test_쉼터_찾기(client, auth):
    assert client.get("/bike/admin/spots", headers=auth).json()["total"] == 3
    got = client.get("/bike/admin/spots?q=해수욕장", headers=auth).json()
    assert {s["id"] for s in got["items"]} == {"S001", "S003"}
    got = client.get("/bike/admin/spots?q=해수욕장&segment=2", headers=auth).json()
    assert [s["id"] for s in got["items"]] == ["S003"]
    assert client.get("/bike/admin/spots?q=서핑", headers=auth).json()["total"] == 1  # 설명에서도 찾음


def test_쉼터_추가_고치기_지우기(client, auth, repo):
    res = client.post("/bike/admin/spots", json=NEW_SPOT, headers=auth)
    assert res.status_code == 201 and res.json()["name"] == "새 쉼터"
    assert repo.get_bike_spot("S900") is not None
    assert client.post("/bike/admin/spots", json=NEW_SPOT, headers=auth).status_code == 409  # 같은 id

    res = client.put("/bike/admin/spots/S900", json={**NEW_SPOT, "name": "고친 쉼터"}, headers=auth)
    assert res.status_code == 200 and repo.get_bike_spot("S900")["name"] == "고친 쉼터"
    assert client.get("/bike/spots/S900").json()["name"] == "고친 쉼터"  # 사이트에도 바로 보임

    assert client.delete("/bike/admin/spots/S900", headers=auth).status_code == 204
    assert repo.get_bike_spot("S900") is None
    assert client.delete("/bike/admin/spots/S900", headers=auth).status_code == 404
    assert client.put("/bike/admin/spots/S900", json=NEW_SPOT, headers=auth).status_code == 404


def test_쉼터_잘못된_값은_422(client, auth):
    assert client.post("/bike/admin/spots", json={**NEW_SPOT, "segment_id": 99}, headers=auth).status_code == 422
    assert client.post("/bike/admin/spots", json={**NEW_SPOT, "name": ""}, headers=auth).status_code == 422


# ---------------------------------------------------------------- 준비물

def test_준비물_찾기_추가_고치기_지우기(client, auth, repo):
    assert client.get("/bike/admin/packing?q=귤", headers=auth).json()["total"] == 1
    item = {"id": 50, "category": "작지만 꼭 필요한 것", "icon": "🎒", "name": "선크림", "why": "바닷바람", "surprise": False}
    assert client.post("/bike/admin/packing", json=item, headers=auth).status_code == 201
    assert client.post("/bike/admin/packing", json=item, headers=auth).status_code == 409
    assert client.put("/bike/admin/packing/50", json={**item, "surprise": True}, headers=auth).json()["surprise"] is True
    assert client.delete("/bike/admin/packing/50", headers=auth).status_code == 204
    assert all(p["id"] != 50 for p in repo.list_packing())


# ---------------------------------------------------------------- 인증센터 · 구간 (고치기만)

def test_인증센터_찾기와_고치기(client, auth, repo):
    assert [c["id"] for c in client.get("/bike/admin/checkpoints?q=송악", headers=auth).json()["items"]] == [2]
    body = {"name": "송악산 인증센터", "area": "대정", "lat": 33.2, "lng": 126.28, "tags": ["맛집"], "stay_note": "메모"}
    res = client.put("/bike/admin/checkpoints/2", json=body, headers=auth)
    assert res.status_code == 200 and repo.list_checkpoints()[1]["name"] == "송악산 인증센터"
    assert client.put("/bike/admin/checkpoints/99", json=body, headers=auth).status_code == 404


def test_구간_찾기와_고치기(client, auth, repo):
    got = client.get("/bike/admin/segments?q=법환", headers=auth).json()["items"]  # 출발·도착 이름에서 찾음
    assert sorted(s["id"] for s in got) == [2, 3]
    body = {"km": 21.5, "kakao_km": 21.0, "minutes": 65, "kcal": 420, "note": "바람 많음"}
    res = client.put("/bike/admin/segments/1", json=body, headers=auth)
    assert res.status_code == 200 and res.json()["note"] == "바람 많음"
    assert repo.get_segment(1)["from_checkpoint"] == 1  # 출발·도착은 그대로
    assert client.put("/bike/admin/segments/99", json=body, headers=auth).status_code == 404
