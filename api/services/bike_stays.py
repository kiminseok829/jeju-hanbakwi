"""인증센터 근처 숙소 (/bike/stays). 한국관광공사 TourAPI 의 위치 기반 목록(숙박)을 인증센터마다 거리순으로 받습니다.

왜 필요한가 (2026-12-03 사용자 경험):
  하루를 달린 뒤 숙소까지 몇 km 더 가는 것이 가장 힘들고, 다음 날 그만큼 되돌아와야 합니다.
  그래서 "인증센터에서 몇 m 에 숙소가 있는지" 와 "근처 숙소가 드문 인증센터" 를 미리 알려 줍니다.

- TourAPI 에 등록된 숙소만 나오므로 실제보다 적을 수 있습니다(화면에 출처와 함께 적음).
- 인증센터 10곳을 한꺼번에 묻고, 결과는 6시간 동안 기억합니다(같은 요청에 TourAPI 를 다시 부르지 않게).
- 키가 없거나 TourAPI 가 안 되면 빈 목록과 source="none" — 화면은 Trip.com·지도 버튼만 보여 줍니다.
"""

import time
from concurrent.futures import ThreadPoolExecutor

import httpx

from config import settings

URL = "https://apis.data.go.kr/B551011/KorService2/locationBasedList2"
RADIUS_M = 3000      # 이 안의 숙소만 (자전거로 10분 남짓)
NEAR_M = 1000        # "가깝다" 의 기준: 인증센터 1km 안
SCARCE_M = 1500      # 가장 가까운 숙소가 이보다 멀면 "근처 숙소 드묾"
TOP = 5              # 인증센터마다 보여 줄 숙소 수
CACHE_SECONDS = 6 * 3600

_cache: dict = {"at": 0.0, "data": None}


def parse_items(body: dict) -> list[dict]:
    """TourAPI 응답 → [{name, address, dist_m, lat, lng, image_url}] (가까운 순). 모양이 다르면 빈 목록."""
    try:
        items = (body["response"]["body"].get("items") or {}).get("item") or []
    except (KeyError, TypeError, AttributeError):
        return []
    if isinstance(items, dict):  # 한 곳뿐이면 목록이 아니라 dict 로 옴
        items = [items]
    out = []
    for it in items:
        try:
            out.append({
                "name": str(it.get("title", "")).strip(),
                "address": str(it.get("addr1", "")).strip(),
                "dist_m": round(float(it.get("dist", 0))),
                "lat": float(it.get("mapy")),
                "lng": float(it.get("mapx")),
                "image_url": (it.get("firstimage") or None),
            })
        except (TypeError, ValueError):
            continue  # 좌표가 없는 곳은 버림
    return sorted((o for o in out if o["name"]), key=lambda o: o["dist_m"])


def summarize(checkpoint_id: int, items: list[dict]) -> dict:
    """인증센터 하나의 요약: 1km 안 숙소 수, 가장 가까운 거리, 드문지 여부, 가까운 순 몇 곳."""
    nearest = items[0]["dist_m"] if items else None
    return {
        "checkpoint_id": checkpoint_id,
        "near_count": sum(1 for i in items if i["dist_m"] <= NEAR_M),
        "nearest_m": nearest,
        "scarce": nearest is None or nearest > SCARCE_M,
        "items": items[:TOP],
    }


def _fetch(cp: dict) -> list[dict]:
    params = {
        "serviceKey": settings.tour_api_key, "MobileOS": "ETC", "MobileApp": "jejubike", "_type": "json",
        "mapX": str(cp["lng"]), "mapY": str(cp["lat"]), "radius": str(RADIUS_M),
        "contentTypeId": "32", "arrange": "E", "numOfRows": "30", "pageNo": "1",
    }
    res = httpx.get(URL, params=params, timeout=8)
    res.raise_for_status()
    return parse_items(res.json())


def nearby_stays(checkpoints: list[dict], fetch=None, now=None) -> dict:
    """{source, radius_m, near_m, items: [인증센터마다 summarize]}. fetch 는 테스트에서 가짜를 꽂는 자리."""
    now = time.time() if now is None else now
    if fetch is None:
        if not settings.tour_api_key:
            return {"source": "none", "radius_m": RADIUS_M, "near_m": NEAR_M, "items": []}
        if _cache["data"] is not None and now - _cache["at"] < CACHE_SECONDS:
            return _cache["data"]
        fetch = _fetch

    def one(cp):
        try:
            return summarize(cp["id"], fetch(cp))
        except Exception as e:  # 한 곳이 실패해도 나머지는 보여 줌. 응답에 키가 섞일 수 있어 종류만 남김
            print(f"[TourAPI] {cp['id']} 실패: {type(e).__name__}", flush=True)
            return None

    with ThreadPoolExecutor(max_workers=10) as pool:  # 10곳을 동시에 (차례로 부르면 10초 가까이 걸림)
        rows = [r for r in pool.map(one, checkpoints) if r is not None]
    data = {"source": "tourapi" if rows else "none", "radius_m": RADIUS_M, "near_m": NEAR_M, "items": rows}
    if rows and fetch is _fetch:
        _cache.update(at=now, data=data)
    return data
