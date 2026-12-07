"""지도용 자전거길 GET /bike/route — docs/api.md 의 모양과 웹(bike/route.js)과 같은 자료인지."""

import json
import re
from pathlib import Path

from services.bike_route import shape

ROUTE_JS = Path(__file__).resolve().parents[2] / "bike" / "route.js"


def test_shape_numbers_segments_from_one():
    got = shape({"route": [[[33.5, 126.5]], [[33.4, 126.3]]],
                 "landmarks": [{"name": "포구", "kind": "port", "seg": 1, "lat": 33.4, "lng": 126.3}]})
    assert [s["id"] for s in got["segments"]] == [1, 2]
    assert got["landmarks"][0]["segment_id"] == 2


def test_route_endpoint(client):
    body = client.get("/bike/route").json()
    assert [s["id"] for s in body["segments"]] == list(range(1, 11))
    assert all(len(s["points"]) > 10 for s in body["segments"])
    assert {m["kind"] for m in body["landmarks"]} <= {"port", "peak"}
    assert "OpenStreetMap" in body["source"]


def test_same_as_web_route_js(client):
    """웹과 앱이 같은 길을 그리도록: route.js 와 서버 자료가 같아야 합니다."""
    text = ROUTE_JS.read_text(encoding="utf-8")
    web = json.loads(re.search(r"const ROUTE = (\[.*?\]);\n", text, re.S).group(1))
    body = client.get("/bike/route").json()
    assert [s["points"] for s in body["segments"]] == web
