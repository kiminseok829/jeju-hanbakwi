"""구간 바람 /bike/wind — 방위, 맞바람·옆바람·뒷바람, 세기, 낮 시간 요약, 날짜 범위, 주소."""

from datetime import date

import pytest

from services import bike_wind

SEG = {"id": 1, "from_checkpoint": 1, "to_checkpoint": 2}
CP1 = {"id": 1, "name": "용두암", "lat": 33.51, "lng": 126.51}
CP2 = {"id": 2, "name": "송악산", "lat": 33.20, "lng": 126.28}
TODAY = date(2026, 12, 3)


def hourly(day, speed, direction, gust):
    """Open-Meteo hourly 모양. speed·direction·gust 는 시(0~23)를 받아 값을 돌려주는 함수."""
    hours = range(24)
    return {
        "time": [f"{day}T{h:02d}:00" for h in hours],
        "wind_speed_10m": [speed(h) for h in hours],
        "wind_direction_10m": [direction(h) for h in hours],
        "wind_gusts_10m": [gust(h) for h in hours],
    }


def test_방위는_북이_0_서가_270():
    assert abs(bike_wind.bearing(33.5, 126.5, 33.5, 126.4) - 270) <= 2
    north = bike_wind.bearing(33.5, 126.5, 33.6, 126.5)
    assert north <= 2 or north >= 358


def test_맞바람_옆바람_뒷바람():
    assert bike_wind.relative_of(0, 0) == "맞바람"
    assert bike_wind.relative_of(180, 0) == "뒷바람"
    assert bike_wind.relative_of(90, 0) == "옆바람"
    assert bike_wind.relative_of(350, 20) == "맞바람"  # 북쪽을 넘나들어도 차이는 30°


def test_세기_말():
    assert bike_wind.strength_of(3.9) == "약한 바람"
    assert bike_wind.strength_of(4) == "꽤 센 바람"
    assert bike_wind.strength_of(8) == "강한 바람"


def test_8방위_이름():
    assert bike_wind.direction_name(45) == "북동풍"
    assert bike_wind.direction_name(350) == "북풍"


def test_낮_시간_평균과_북쪽을_넘나드는_방향():
    h = hourly("2026-12-03",
               speed=lambda h: 5 if 9 <= h <= 18 else 20,
               direction=lambda h: 350 if h <= 13 else 10,
               gust=lambda h: 9 if 9 <= h <= 18 else 30)
    got = bike_wind.summarize_day(h, "2026-12-03")
    assert got["speed_ms"] == 5.0 and got["gust_ms"] == 9.0
    d = got["direction_deg"]
    assert d <= 1 or d >= 359  # 단순 평균이면 180° 가 됨


def test_돌풍만_없으면_null_속도가_없으면_None():
    h = hourly("2026-12-03", speed=lambda h: 3, direction=lambda h: 90, gust=lambda h: None)
    assert bike_wind.summarize_day(h, "2026-12-03")["gust_ms"] is None
    empty = hourly("2026-12-03", speed=lambda h: None, direction=lambda h: None, gust=lambda h: None)
    assert bike_wind.summarize_day(empty, "2026-12-03") is None


def test_구간_바람_날짜_범위와_자료_없음():
    good = lambda lat, lng, day: hourly(day, lambda h: 6, lambda h: 45, lambda h: 10)
    with pytest.raises(ValueError):
        bike_wind.segment_wind(SEG, CP1, CP2, "2026-12-10", fetch=good, today=TODAY)  # 7일 뒤
    with pytest.raises(ValueError):
        bike_wind.segment_wind(SEG, CP1, CP2, "2026-12-02", fetch=good, today=TODAY)  # 어제
    none = lambda lat, lng, day: hourly(day, lambda h: None, lambda h: None, lambda h: None)
    with pytest.raises(LookupError):
        bike_wind.segment_wind(SEG, CP1, CP2, "2026-12-04", fetch=none, today=TODAY)


def test_구간_바람_결과_모양():
    calls = []

    def fetch(lat, lng, day):
        calls.append((lat, lng))
        return hourly(day, lambda h: 6, lambda h: 45, lambda h: 10)

    got = bike_wind.segment_wind(SEG, CP1, CP2, "2026-12-03", fetch=fetch, today=TODAY)
    assert calls == [(pytest.approx(33.355), pytest.approx(126.395))]  # 두 인증센터의 가운데
    assert got["from_name"] == "용두암" and got["to_name"] == "송악산"
    assert got["direction_name"] == "북동풍" and got["strength"] == "꽤 센 바람"
    assert got["relative"] == "뒷바람"  # 남서쪽으로 달리는데 북동풍 → 등 뒤에서
    assert got["hours"] == "09~18시" and got["source"] == "open-meteo-kma"


def test_주소_정상과_오류(client, monkeypatch):
    def fake(seg, start, end, day, fetch=None, today=None):
        return {"segment_id": seg["id"], "from_name": start["name"], "to_name": end["name"], "date": day,
                "hours": "09~18시", "speed_ms": 6.0, "gust_ms": None, "direction_deg": 45, "direction_name": "북동풍",
                "heading_deg": 225, "relative": "뒷바람", "strength": "꽤 센 바람", "source": "open-meteo-kma"}

    monkeypatch.setattr(bike_wind, "segment_wind", fake)
    res = client.get("/bike/wind?segment_id=3&date=2026-12-03")  # 마지막 구간: 도착이 첫 인증센터
    assert res.status_code == 200
    body = res.json()
    assert body["from_name"] == "법환바당" and body["to_name"] == "용두암" and body["gust_ms"] is None
    assert client.get("/bike/wind?segment_id=99&date=2026-12-03").status_code == 404
    assert client.get("/bike/wind?segment_id=1&date=abc").status_code == 400


def test_주소_날짜밖_400_자료없음_404_서비스실패_503(client, monkeypatch):
    for exc, code in ((ValueError("x"), 400), (LookupError("x"), 404), (RuntimeError("x"), 503)):
        def boom(*a, _e=exc, **k):
            raise _e
        monkeypatch.setattr(bike_wind, "segment_wind", boom)
        assert client.get("/bike/wind?segment_id=1&date=2026-12-03").status_code == code


def test_KMA가_비면_기본_모델로_다시_받고_출처를_바꾼다(monkeypatch):
    def fake_fetch(lat, lng, day, model="kma_seamless"):
        if model == "kma_seamless":
            return hourly(day, lambda h: None, lambda h: None, lambda h: None)
        return hourly(day, lambda h: 3, lambda h: 90, lambda h: 5)

    monkeypatch.setattr(bike_wind, "_fetch", fake_fetch)
    bike_wind._cache.clear()
    got = bike_wind.segment_wind(SEG, CP1, CP2, "2026-12-03", today=TODAY)
    assert got["source"] == "open-meteo" and got["speed_ms"] == 3.0
    bike_wind._cache.clear()


def test_하늘_비눈은_2시간부터_아니면_가장_많은_하늘():
    assert bike_wind.sky_of([0, 1, 0, 2, 3]) == "맑음"
    assert bike_wind.sky_of([3, 3, 45, 0]) == "흐림"
    assert bike_wind.sky_of([2, 2, 1]) == "구름"
    assert bike_wind.sky_of([0, 0, 0, 61, 0]) == "맑음"   # 비 1시간은 맑음으로
    assert bike_wind.sky_of([0, 61, 80, 0]) == "비"
    assert bike_wind.sky_of([71, 73, 61]) == "눈"
    assert bike_wind.sky_of([None, None]) is None and bike_wind.sky_of([]) is None


def test_낮_요약에_하늘과_강수량():
    h = hourly("2026-12-03", speed=lambda h: 5, direction=lambda h: 90, gust=lambda h: 9)
    h["weather_code"] = [61 if 10 <= x <= 12 else 3 for x in range(24)]
    h["precipitation"] = [1.5 if 10 <= x <= 12 else 0 for x in range(24)]
    got = bike_wind.summarize_day(h, "2026-12-03")
    assert got["sky"] == "비" and got["rain_mm"] == 4.5


def test_낮_평균_기온():
    h = hourly("2026-12-03", speed=lambda h: 5, direction=lambda h: 90, gust=lambda h: 9)
    h["temperature_2m"] = [10 if x < 14 else 14 for x in range(24)]  # 09~13시 10도(5칸), 14~18시 14도(5칸)
    assert bike_wind.summarize_day(h, "2026-12-03")["temp_c"] == 12.0


def test_날씨_코드가_없으면_하늘은_null():
    h = hourly("2026-12-03", speed=lambda h: 5, direction=lambda h: 90, gust=lambda h: 9)
    got = bike_wind.summarize_day(h, "2026-12-03")
    assert got["sky"] is None and got["rain_mm"] is None and got["temp_c"] is None
