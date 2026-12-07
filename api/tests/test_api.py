"""주소별 동작. docs/api.md 의 약속을 지키는지 확인합니다."""


def test_health_and_meta(client):
    assert client.get("/health").json() == {"status": "ok"}
    meta = client.get("/meta").json()
    assert "바다" in meta["themes"]
    assert meta["areas"] == ["제주시", "서귀포시", "동부", "서부"]
    assert "쇼핑" in meta["categories"]


# ---------------------------------------------------------------- 관광지

def test_spots_default_page(client):
    body = client.get("/spots").json()
    assert len(body["items"]) == 12 and body["total"] == 12 and body["next_cursor"] is None
    first = body["items"][0]
    assert set(first) == {"id", "title", "category", "area", "address", "lat", "lng", "image_url", "image_credit", "image_source_url", "overview", "one_liner", "theme_tags", "indoor"}


def walk_spots(client, **params):
    ids, cursor = [], None
    for _ in range(20):
        body = client.get("/spots", params={**params, **({"cursor": cursor} if cursor else {})}).json()
        ids += [s["id"] for s in body["items"]]
        cursor = body["next_cursor"]
        if cursor is None:
            return ids, body["total"]
    raise AssertionError("끝나지 않음")


def test_spots_cursor(client):
    ids, total = walk_spots(client, limit=5)
    assert ids == list(range(1, 13)) and total == 12          # 5 · 5 · 2, 빠짐·겹침 없음
    last = client.get("/spots", params={"limit": 6, "cursor": client.get("/spots", params={"limit": 6}).json()["next_cursor"]}).json()
    assert [s["id"] for s in last["items"]] == list(range(7, 13)) and last["next_cursor"] is None  # 딱 떨어지면 빈 쪽 없음


def test_spots_search_with_cursor(client):
    ids, total = walk_spots(client, area="서부", limit=2)
    assert total == len(ids) and ids and all(client.get(f"/spots/{i}").json()["area"] == "서부" for i in ids)
    ids, _ = walk_spots(client, theme="바다", limit=1)
    assert 1 in ids and 3 in ids
    assert walk_spots(client, indoor=True, category="문화시설", limit=2)[0] == [5, 6, 7]
    assert walk_spots(client, q="오름")[0] == [9]              # 이름에서 찾기
    assert client.get("/spots", params={"q": "오름),title.eq.x"}).status_code == 200   # 조건을 바꾸는 글자가 있어도 오류 없음
    from services.spot_search import clean_q
    assert clean_q(" 오름),title.eq.*x% ") == "오름 title eq x" and clean_q("한라-산") == "한라-산"
    assert client.get("/spots", params={"q": "없는곳"}).json() == {"items": [], "total": 0, "next_cursor": None}


def test_spots_bad_query_is_rejected(client):
    assert client.get("/spots", params={"limit": 0}).status_code == 422
    assert client.get("/spots", params={"limit": 51}).status_code == 422
    assert client.get("/spots", params={"theme": "없는테마"}).status_code == 422
    assert client.get("/spots", params={"area": "부산"}).status_code == 422
    assert client.get("/spots", params={"cursor": "엉터리"}).status_code == 400
    assert client.get("/spots", params={"cursor": "WyJhIl0"}).status_code == 400   # 숫자가 아닌 커서


def test_spot_detail_and_404(client):
    assert client.get("/spots/1").json()["title"] == "성산일출봉"
    missing = client.get("/spots/9999")
    assert missing.status_code == 404
    assert "detail" in missing.json()
