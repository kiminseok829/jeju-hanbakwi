"""자전거 일주 주소와 계산. docs/api.md "자전거 일주" 의 약속을 지키는지 확인합니다."""

from services.bike import climb_of, level_of, steepest_of


# ---------------------------------------------------------------- 계산 (화면·DB 없이)

def test_level_by_max_height():
    assert level_of(12) == "평지"
    assert level_of(39) == "평지"
    assert level_of(40) == "언덕"
    assert level_of(79) == "언덕"
    assert level_of(80) == "오르막"
    assert level_of(None) == "평지"


def test_climb_counts_only_going_up():
    assert climb_of([0, 10, 5, 20]) == 25   # +10, -5(빼지 않음), +15
    assert climb_of([30, 20, 10]) == 0
    assert climb_of([]) == 0


def test_steepest_finds_hardest_km():
    # 10칸 · 10km → 한 칸이 1km. 가장 많이 오르는 1km 는 40→60 또는 60→80 (+20m, 2%)
    steep = steepest_of([0, 10, 20, 30, 40, 60, 80, 100, 110, 120], 10)
    assert steep == {"from_km": 4.0, "to_km": 5.0, "rise": 20, "grade": 2.0}


def test_steepest_is_none_when_flat_or_no_length():
    assert steepest_of([5, 6, 5, 7, 6, 5, 8, 6, 5, 12], 20) is None   # 10m 넘게 오르는 곳이 없음
    assert steepest_of([0, 50], None) is None
    assert steepest_of([], 10) is None


# ---------------------------------------------------------------- 주소

def test_checkpoints(client):
    body = client.get("/bike/checkpoints").json()
    assert [c["name"] for c in body] == ["용두암", "송악산", "법환바당"]
    assert set(body[0]) == {"id", "name", "area", "lat", "lng", "tags", "stay_note",   # 카카오 좌표는 내보내지 않음
                            "image_url", "image_credit", "image_source_url", "photo_note"}


def test_checkpoints_have_web_photos(client):
    """숙소 카드 사진: 웹과 같은 사진을 웹 배포 주소에서, 출처와 함께."""
    first = client.get("/bike/checkpoints").json()[0]
    assert first["image_url"] == "https://jeju-hanbakwi-bike.vercel.app/images/checkpoints/T228853.jpg"
    assert first["image_credit"] == "한국관광공사 · 공공누리 제1유형"
    assert first["photo_note"] == "용두암"


def test_unknown_checkpoint_has_no_photo():
    from services.checkpoint_photos import with_photo
    got = with_photo({"id": 99, "name": "없는 곳"})
    assert got["image_url"] is None and got["photo_note"] is None and got["name"] == "없는 곳"


def test_segments_have_names_and_calculated_values(client):
    body = client.get("/bike/segments").json()
    assert [(s["from_name"], s["to_name"]) for s in body] == [("용두암", "송악산"), ("송악산", "법환바당"), ("법환바당", "용두암")]
    assert [s["level"] for s in body] == ["평지", "오르막", "언덕"]
    assert body[1]["climb"] == 120
    assert body[0]["steepest"] is None and body[1]["steepest"]["rise"] == 20


def test_segment_detail_has_spots_in_route_order_and_404(client):
    body = client.get("/bike/segments/2").json()
    assert [s["name"] for s in body["spots"]] == ["산방산", "중문색달해수욕장"]
    missing = client.get("/bike/segments/99")
    assert missing.status_code == 404 and "detail" in missing.json()


def test_spots_filters(client):
    assert client.get("/bike/spots").json()["total"] == 3
    assert [s["id"] for s in client.get("/bike/spots", params={"segment": 2}).json()["items"]] == ["S002", "S003"]
    assert [s["name"] for s in client.get("/bike/spots", params={"kind": "해변"}).json()["items"]] == ["이호테우해수욕장", "중문색달해수욕장"]
    assert client.get("/bike/spots", params={"segment": 11}).status_code == 422   # 구간은 1~10
    assert client.get("/bike/spots", params={"segment": 0}).status_code == 422


def test_spots_featured_flag(client):
    # 구간 대표 쉼터 표시가 오고, DB 에 값이 없으면 False 로 채워집니다.
    items = client.get("/bike/spots", params={"segment": 2}).json()["items"]
    assert [s["featured"] for s in items] == [True, False]
    assert client.get("/bike/spots/S001").json()["featured"] is False


def test_spot_detail_and_404(client):
    assert client.get("/bike/spots/S002").json()["kind"] == "오름·산"
    assert client.get("/bike/spots/S999").status_code == 404


def test_packing_and_surprise_filter(client):
    assert client.get("/bike/packing").json()["total"] == 3
    only = client.get("/bike/packing", params={"surprise": "true"}).json()
    assert [p["name"] for p in only["items"]] == ["귤 3~4개", "지퍼백"]


def test_summary(client):
    body = client.get("/bike/summary").json()
    assert body["total_km"] == 40 and body["checkpoints"] == 3 and body["segments"] == 3
    assert body["highest"] == {"segment_id": 2, "max_height": 120}
    assert body["flat_km"] == 20 and body["flat_percent"] == 50
    assert body["riding_minutes"] == 150
    assert body["total_climb"] == 13 + 120 + 50   # 구간별 오르는 높이 합
