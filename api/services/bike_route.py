"""지도에 그릴 자전거길 (GET /bike/route). 웹의 bike/route.js 와 같은 자료를 앱에 줍니다.

자료(api/data/bike_route.json)는 bike/tools/make_route.py 가 route.js 와 함께 만듭니다. 손으로 고치지 않습니다.
길 모양은 바뀔 일이 거의 없어서 DB 에 넣지 않고 파일 하나로 둡니다.
"""

import json
from functools import lru_cache
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data" / "bike_route.json"
SOURCE = "길: © OpenStreetMap 기여자 (ODbL) · 랜드마크: 한국관광공사 TourAPI"


def shape(raw: dict) -> dict:
    """파일 모양(0부터 센 구간 순서) → 주소 모양(구간 번호 1~10, docs/api.md)."""
    return {
        "source": SOURCE,
        "segments": [{"id": i + 1, "points": points} for i, points in enumerate(raw["route"])],
        "landmarks": [
            {"name": m["name"], "kind": m["kind"], "segment_id": m["seg"] + 1, "lat": m["lat"], "lng": m["lng"]}
            for m in raw["landmarks"]
        ],
    }


@lru_cache(maxsize=1)
def load() -> dict:
    """한 번 읽어 두고 계속 씁니다. (파일이 바뀌면 서버를 다시 켜야 함)"""
    return shape(json.loads(DATA.read_text(encoding="utf-8")))
