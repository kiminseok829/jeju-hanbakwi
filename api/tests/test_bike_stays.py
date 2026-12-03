"""인증센터 근처 숙소 /bike/stays — TourAPI 응답 읽기, 1km 안 숙소 수, "드묾" 판단, 키가 없을 때."""

from services import bike_stays


def tour_body(*items):
    """TourAPI locationBasedList2 응답 모양."""
    return {"response": {"header": {"resultCode": "0000"}, "body": {"items": {"item": list(items)}, "totalCount": len(items)}}}


def item(title, dist, img=""):
    return {"title": title, "addr1": "제주특별자치도", "dist": str(dist), "mapx": "126.5", "mapy": "33.5", "firstimage": img}


def test_TourAPI_응답을_가까운_순으로_읽는다():
    got = bike_stays.parse_items(tour_body(item("먼 호텔", "1500.4"), item("가까운 게스트하우스", "190.6", "http://img"), item("", "10")))
    assert [(g["name"], g["dist_m"]) for g in got] == [("가까운 게스트하우스", 191), ("먼 호텔", 1500)]  # 이름 없는 곳은 버림
    assert got[0]["image_url"] == "http://img" and got[1]["image_url"] is None


def test_한_곳뿐이거나_비어도_목록으로():
    one = {"response": {"body": {"items": {"item": item("한 곳", 300)}}}}
    assert len(bike_stays.parse_items(one)) == 1
    assert bike_stays.parse_items({"response": {"body": {"items": ""}}}) == []
    assert bike_stays.parse_items({"이상한": "모양"}) == []


def test_요약_1km_안_수와_드묾():
    near = bike_stays.summarize(2, [{"dist_m": d} for d in (191, 450, 980, 1200, 2500, 2900)])
    assert near["near_count"] == 3 and near["nearest_m"] == 191 and near["scarce"] is False
    assert len(near["items"]) == 5
    far = bike_stays.summarize(3, [{"dist_m": 2190}])
    assert far["near_count"] == 0 and far["scarce"] is True
    none = bike_stays.summarize(9, [])
    assert none["nearest_m"] is None and none["scarce"] is True


def test_인증센터마다_묻고_실패한_곳은_빼고_돌려준다():
    def fetch(cp):
        if cp["id"] == 2:
            raise TimeoutError
        return [{"name": f"숙소{cp['id']}", "address": "", "dist_m": 100 * cp["id"], "lat": 33.5, "lng": 126.5, "image_url": None}]

    data = bike_stays.nearby_stays([{"id": 1, "lat": 33.5, "lng": 126.5}, {"id": 2, "lat": 33.4, "lng": 126.3}], fetch=fetch)
    assert data["source"] == "tourapi"
    assert [r["checkpoint_id"] for r in data["items"]] == [1]


def test_키가_없으면_빈_목록(client):
    body = client.get("/bike/stays").json()
    assert body == {"source": "none", "radius_m": 3000, "near_m": 1000, "items": []}


def test_주소는_인증센터_목록으로_TourAPI_를_부른다(client, monkeypatch):
    seen = []

    def fake(checkpoints):
        seen.extend(c["id"] for c in checkpoints)
        return {"source": "tourapi", "radius_m": 3000, "near_m": 1000, "items": [bike_stays.summarize(1, [])]}

    monkeypatch.setattr(bike_stays, "nearby_stays", fake)
    body = client.get("/bike/stays").json()
    assert seen == [1, 2, 3]
    assert body["items"][0]["scarce"] is True
