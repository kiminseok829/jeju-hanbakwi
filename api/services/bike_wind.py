"""구간 바람 (/bike/wind). 고른 날·고른 구간의 낮(09~18시) 바람을 요약하고 맞바람인지 알려 줍니다.

왜 필요한가 (2026-12-03 사용자와 정함):
  타 보기 전에는 맞바람이 얼마나 힘든지 모르고, 바람 때문에 일정을 바꾸기도 어렵습니다(체크포인트까지는 가야 함).
  그래서 "일정을 바꾸라" 가 아니라 "맞바람에 대비하라" 를 미리 알려 줍니다.

- 자료: Open-Meteo 의 기상청 KMA 모델(키 없음). 기상청 공식 발표값은 아닙니다(화면에 적음).
  2026-12-07 확인: Open-Meteo 의 KMA 모델 값이 몇 주째 전부 null 이라, 비어 있으면 Open-Meteo 기본 모델(best_match)로
  한 번 더 부르고 source 를 "open-meteo" 로 바꿔 화면이 출처를 바르게 적게 합니다.
- 구간 방향은 출발 → 도착 인증센터의 직선 방위(해안선 굽이는 무시한 대략값), 바람은 두 곳의 가운데 점.
- 같은 (구간, 날짜) 는 1시간 동안 기억합니다(같은 요청에 날씨 서비스를 다시 부르지 않게).
"""

import math
import time
from datetime import date, datetime, timedelta, timezone

import httpx

URL = "https://api.open-meteo.com/v1/forecast"
DAY_HOURS = range(9, 19)    # 09~18시 (18시 포함) — 실제로 달리는 시간
DAYS_AHEAD = 6              # 오늘 ~ 6일 뒤 (KMA 모델 예보 범위 안)
CACHE_SECONDS = 3600
KST = timezone(timedelta(hours=9))
NAMES = ["북풍", "북동풍", "동풍", "남동풍", "남풍", "남서풍", "서풍", "북서풍"]

_cache: dict = {}  # (segment_id, date) → (기억한 시각, 결과)


def bearing(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """1 → 2 로 가는 방위(0=북, 시계 방향, 0~360)."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lng2 - lng1)
    x = math.sin(dl) * math.cos(p2)
    y = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return math.degrees(math.atan2(x, y)) % 360


def relative_of(wind_from_deg: float, heading_deg: float) -> str:
    """바람이 불어오는 방향과 달리는 방향의 차이로 맞바람(≤45°)·뒷바람(≥135°)·옆바람."""
    diff = abs((wind_from_deg - heading_deg + 180) % 360 - 180)  # 0~180, 북쪽을 넘나들어도 바르게
    if diff <= 45:
        return "맞바람"
    if diff >= 135:
        return "뒷바람"
    return "옆바람"


def strength_of(speed_ms: float) -> str:
    if speed_ms < 4:
        return "약한 바람"
    if speed_ms < 8:
        return "꽤 센 바람"
    return "강한 바람"


def direction_name(deg: float) -> str:
    """8방위 이름 (바람이 불어오는 쪽)."""
    return NAMES[round((deg % 360) / 45) % 8]


# WMO 날씨 코드 → 하늘. 화면이 지도 배경(해·구름·비·눈)을 고르는 데 씁니다 (2026-12-07 사용자 요청).
RAIN_CODES = {51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99}
SNOW_CODES = {71, 73, 75, 77, 85, 86}
SKY_OF_CODE = {0: "맑음", 1: "맑음", 2: "구름", 3: "흐림", 45: "흐림", 48: "흐림"}


def sky_of(codes: list) -> str | None:
    """낮 시간 날씨 코드들 → 맑음·구름·흐림·비·눈. 비·눈은 잠깐(1시간)이면 무시하고 2시간부터."""
    codes = [c for c in codes if c is not None]
    if not codes:
        return None
    snow = sum(c in SNOW_CODES for c in codes)
    rain = sum(c in RAIN_CODES for c in codes)
    if snow >= 2 and snow >= rain:
        return "눈"
    if rain + snow >= 2:
        return "비"
    skies = [SKY_OF_CODE.get(c, "흐림") for c in codes if c not in RAIN_CODES | SNOW_CODES]
    return max(["맑음", "구름", "흐림"], key=skies.count)


def summarize_day(hourly: dict, day: str) -> dict | None:
    """그날 09~18시 평균 풍속·최대 돌풍·벡터 평균 풍향. 풍속 값이 하나도 없으면 None(예보 범위 밖)."""
    wanted = {f"{day}T{h:02d}:00" for h in DAY_HOURS}
    rows = [i for i, t in enumerate(hourly.get("time") or []) if t in wanted]
    speeds, dirs, gusts = [], [], []
    codes = [(hourly.get("weather_code") or [None] * (i + 1))[i] for i in rows]
    rains = [r for r in ((hourly.get("precipitation") or [None] * (i + 1))[i] for i in rows) if r is not None]
    temps = [t for t in ((hourly.get("temperature_2m") or [None] * (i + 1))[i] for i in rows) if t is not None]
    for i in rows:
        s = hourly["wind_speed_10m"][i]
        d = hourly["wind_direction_10m"][i]
        g = (hourly.get("wind_gusts_10m") or [None] * (i + 1))[i]
        if s is not None and d is not None:
            speeds.append(s)
            dirs.append(d)
        if g is not None:
            gusts.append(g)
    if not speeds:
        return None
    # 방향은 단순 평균하면 350°·10° → 180° 가 되므로, 풍속을 실은 벡터로 더해 평균 방향을 구함
    x = sum(s * math.sin(math.radians(d)) for s, d in zip(speeds, dirs))
    y = sum(s * math.cos(math.radians(d)) for s, d in zip(speeds, dirs))
    direction = round(math.degrees(math.atan2(x, y)) % 360) % 360
    return {
        "speed_ms": round(sum(speeds) / len(speeds), 1),
        "gust_ms": round(max(gusts), 1) if gusts else None,
        "direction_deg": direction,
        "sky": sky_of(codes),
        "rain_mm": round(sum(rains), 1) if rains else None,
        # 앱 첫 화면 "오늘 날씨" 카드용 (웹 카드처럼 "맑음 14°C · 바람 6m/s")
        "temp_c": round(sum(temps) / len(temps), 1) if temps else None,
    }


def parse_date(text: str) -> str:
    """'YYYY-MM-DD' 인지 확인. 틀리면 ValueError."""
    return date.fromisoformat(text).isoformat()


def _fetch(lat: float, lng: float, day: str, model: str = "kma_seamless") -> dict:
    params = {
        "latitude": f"{lat:.4f}", "longitude": f"{lng:.4f}", "models": model,
        "hourly": "wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,precipitation,temperature_2m", "wind_speed_unit": "ms",
        "timezone": "Asia/Seoul", "start_date": day, "end_date": day,
    }
    res = httpx.get(URL, params=params, timeout=8)
    res.raise_for_status()
    return res.json().get("hourly") or {}


def segment_wind(seg: dict, start_cp: dict, end_cp: dict, day: str, fetch=None, today=None) -> dict:
    """구간 하나의 그날 바람. 날짜 밖 ValueError, 자료 없음 LookupError, 날씨 서비스 실패는 그대로 올림.
    fetch·today 는 테스트에서 가짜를 꽂는 자리."""
    day = parse_date(day)
    today = today or datetime.now(KST).date()
    if not (today <= date.fromisoformat(day) <= today + timedelta(days=DAYS_AHEAD)):
        raise ValueError(f"날짜는 오늘부터 {DAYS_AHEAD}일 뒤까지 고를 수 있습니다.")

    real = fetch is None
    key = (seg["id"], day)
    if real and key in _cache and time.time() - _cache[key][0] < CACHE_SECONDS:
        return _cache[key][1]

    lat = (start_cp["lat"] + end_cp["lat"]) / 2
    lng = (start_cp["lng"] + end_cp["lng"]) / 2
    source = "open-meteo-kma"
    summary = summarize_day((fetch or _fetch)(lat, lng, day), day)
    if summary is None and real:  # KMA 모델이 비어 있으면 기본 모델로 한 번 더 (위 설명)
        source = "open-meteo"
        summary = summarize_day(_fetch(lat, lng, day, "best_match"), day)
    if summary is None:
        raise LookupError("아직 그날 예보가 없습니다.")

    heading = bearing(start_cp["lat"], start_cp["lng"], end_cp["lat"], end_cp["lng"])
    data = {
        "segment_id": seg["id"], "from_name": start_cp["name"], "to_name": end_cp["name"], "date": day,
        "hours": "09~18시", **summary,
        "direction_name": direction_name(summary["direction_deg"]),
        "heading_deg": round(heading) % 360,
        "relative": relative_of(summary["direction_deg"], heading),
        "strength": strength_of(summary["speed_ms"]),
        "source": source,
    }
    if real:
        _cache[key] = (time.time(), data)
    return data
