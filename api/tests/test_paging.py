"""커서 방식 나눠 받기 — /bike/spots(limit 줄 때만) 와 관리자 목록 4가지."""

import pytest

from services import paging
from tests.test_bike_admin import NEW_SPOT, admin_on, auth  # noqa: F401  (관리자 토큰 fixture 를 함께 씀)

ROWS = [{"id": f"S{i:03d}", "ord": i // 2} for i in range(7)]   # ord 가 같은 줄이 있어 id 로 이어 정렬


def walk(fetch):
    """next_cursor 를 따라 끝까지 받아 id 를 모음."""
    ids, cursor = [], None
    for _ in range(20):
        body = fetch(cursor)
        ids += [r["id"] for r in body["items"]]
        cursor = body["next_cursor"]
        if cursor is None:
            return ids, body["total"]
    raise AssertionError("끝나지 않음")


def test_page_는_빠짐도_겹침도_없이_끝까지():
    ids, total = walk(lambda c: paging.page(list(reversed(ROWS)), 3, c, paging.spot_key))
    assert ids == [r["id"] for r in ROWS] and total == 7


def test_limit_이_없으면_전부_next_cursor_없음():
    got = paging.page(ROWS, None, None, paging.spot_key)
    assert len(got["items"]) == 7 and got["next_cursor"] is None


def test_사이에_곳이_더해져도_같은_곳이_두_번_안_나온다():
    first = paging.page(ROWS, 3, None, paging.spot_key)
    grown = [{"id": "S000a", "ord": 0}] + ROWS            # 이미 지나간 자리에 새 곳
    second = paging.page(grown, 3, first["next_cursor"], paging.spot_key)
    seen = [r["id"] for r in first["items"]]
    assert not set(seen) & {r["id"] for r in second["items"]}
    assert second["items"][0]["id"] == "S003"


@pytest.mark.parametrize("bad", ["@@@", "bm90IGpzb24", paging.encode(("a",)), paging.encode((1, 2)), paging.encode(("x", "S001"))])
def test_틀린_커서는_BadCursor(bad):
    with pytest.raises(paging.BadCursor):
        paging.page(ROWS, 3, bad, paging.spot_key)


def test_bike_spots_커서(client):
    assert client.get("/bike/spots").json()["next_cursor"] is None          # 예전처럼 전부
    ids, total = walk(lambda c: client.get("/bike/spots", params={"limit": 2, **({"cursor": c} if c else {})}).json())
    assert ids == ["S001", "S002", "S003"] and total == 3
    assert client.get("/bike/spots", params={"limit": 2, "cursor": "엉터리"}).status_code == 400
    assert client.get("/bike/spots", params={"limit": 51}).status_code == 422


def test_관리자_찾기도_커서로(client, auth):  # noqa: F811
    for i in range(4):
        assert client.post("/bike/admin/spots", json={**NEW_SPOT, "id": f"S9{i}", "name": f"검색용 쉼터{i}", "ord": 50 + i},
                           headers=auth).status_code == 201

    def fetch(c):
        return client.get("/bike/admin/spots", params={"q": "검색용", "limit": 3, **({"cursor": c} if c else {})},
                          headers=auth).json()

    ids, total = walk(fetch)
    assert ids == ["S90", "S91", "S92", "S93"] and total == 4
    first = client.get("/bike/admin/packing", params={"limit": 1}, headers=auth).json()
    assert len(first["items"]) == 1 and first["next_cursor"]
    assert client.get("/bike/admin/segments", params={"cursor": "x"}, headers=auth).status_code == 400
