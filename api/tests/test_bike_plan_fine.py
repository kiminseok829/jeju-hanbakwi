"""세밀한 조절: 쉼터·포구에서도 하루를 끝내기 (services/bike_plan.py · bike_plan_ai.make_plan). DB·AI 없이."""

from services import bike_plan_ai, gemini
from services.bike_plan import build_loop, fine_stops, locate, make_stops, places_from, slice_loop, wants_fine
from tests.fakes import BIKE_CHECKPOINTS, BIKE_SEGMENTS

# 테스트 길: 인증센터끼리 곧은 선 (가운데 점 하나). 공식 거리 20·10·10km 에 맞게 늘이고 줄임
C1, C2, C3 = (33.51, 126.51), (33.20, 126.28), (33.23, 126.51)
MID1 = ((C1[0] + C2[0]) / 2, (C1[1] + C2[1]) / 2)
ROUTE = {1: [list(C1), list(MID1), list(C2)], 2: [list(C2), list(C3)], 3: [list(C3), list(C1)]}
SPOTS = [{"id": "S900", "name": "가운데 쉼터", "lat": MID1[0], "lng": MID1[1], "kind": "해변"},
         {"id": "S901", "name": "먼 산", "lat": 33.40, "lng": 126.90, "kind": "오름·산"}]  # 길에서 멀어서 빠짐
LANDMARKS = [{"name": "오름", "kind": "oreum", "lat": MID1[0], "lng": MID1[1]}]  # 오름은 하루 끝으로 안 씀


def loop():
    return build_loop(ROUTE, BIKE_SEGMENTS, 1)


def no_ai(monkeypatch):
    def ask_json(*_, **__):
        raise gemini.AiUnavailable("키 없음")
    monkeypatch.setattr(gemini, "ask_json", ask_json)


def test_한_바퀴_선은_공식_거리에_맞춘다():
    lp = loop()
    assert round(lp["total"]) == 40
    assert round(locate(lp, *MID1)["km"]) == 10      # 1구간(20km) 한가운데
    assert locate(lp, *MID1)["off"] < 0.01


def test_길_가까운_쉼터만_끼워_넣고_오름은_뺀다():
    stops = fine_stops(make_stops(BIKE_CHECKPOINTS, BIKE_SEGMENTS, 1), loop(), places_from(SPOTS, LANDMARKS))
    assert [s["id"] for s in stops] == ["C1", "S900", "C2", "C3", "C1"]
    assert round(stops[1]["km"]) == 10


def test_그날_길은_시작과_끝_지점을_포함한다():
    pts = slice_loop(loop(), 0, 10)
    assert pts[0] == [C1[0], C1[1]]
    assert abs(pts[-1][0] - MID1[0]) < 1e-6


def test_세밀한_조절_요청_알아보기():
    assert wants_fine("쉼터에서도 멈추게 세밀하게")
    assert wants_fine("하루 15km 정도로")
    assert not wants_fine("하루 더 늘려줘")


def test_인증센터_수보다_많은_날이면_쉼터에서도_끊고_길을_붙인다(monkeypatch):
    no_ai(monkeypatch)
    body = bike_plan_ai.make_plan({"message": "4일로 해줘", "days": 3, "start": 1}, BIKE_CHECKPOINTS, BIKE_SEGMENTS,
                                  limit=None, route=ROUTE, spots=SPOTS, landmarks=LANDMARKS)
    assert [d["to_id"] for d in body["days"]] == ["S900", "C2", "C3", "C1"]
    assert body["fine"] is True
    assert all(len(d["points"]) >= 2 for d in body["days"])
    assert not any(k.startswith("_") for d in body["days"] for k in d)


def test_길_자료가_없으면_인증센터에서만(monkeypatch):
    no_ai(monkeypatch)
    body = bike_plan_ai.make_plan({"message": "쉼터에서도 멈추게", "days": 2, "start": 1}, BIKE_CHECKPOINTS, BIKE_SEGMENTS, limit=None)
    assert all(d["to_id"].startswith("C") for d in body["days"])
    assert body["fine"] is False
