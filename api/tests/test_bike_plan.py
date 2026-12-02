"""일정 나누기 계산 (services/bike_plan.py). DB·AI 없이 숫자만 봅니다."""

from services.bike_plan import (
    ends_from_ids, make_stops, mentions_days, min_days, parse_days, parse_max_km, split_even, trip_name,
)
from tests.fakes import BIKE_CHECKPOINTS, BIKE_SEGMENTS

# 테스트 코스: 용두암(1) -20km→ 송악산(2) -10km→ 법환바당(3) -10km→ 용두암


def stops(start=1):
    return make_stops(BIKE_CHECKPOINTS, BIKE_SEGMENTS, start)


def test_멈출_곳은_출발점부터_한_바퀴_순서이고_끝은_출발점():
    s = stops(2)
    assert [x["id"] for x in s] == ["C2", "C3", "C1", "C2"]
    assert [x["km"] for x in s] == [0, 10, 20, 40]
    assert s[-1]["end"] is True


def test_가장_긴_날이_가장_짧게_나눈다():
    plan = split_even(stops(), 2, BIKE_SEGMENTS)
    assert [d["km"] for d in plan] == [20, 20]
    assert [d["to_name"] for d in plan] == ["송악산", "용두암"]
    # 둘째 날은 120m 오르막 구간을 지남
    assert plan[1]["max_height"] == 120 and plan[1]["level"] == "오르막"


def test_인증센터_수보다_많은_날은_최대로_맞춘다():
    assert len(split_even(stops(), 9, BIKE_SEGMENTS)) == 3


def test_지어낸_곳과_뒤로_가는_곳은_버리고_마지막은_출발점으로():
    s = stops()
    assert ends_from_ids(["C9", "C3", "C2"], s) == [2, 3]   # C9 없음, C2 는 C3 뒤라 건너뜀, 끝은 자동
    assert ends_from_ids(["없는곳"], s) is None


def test_말에서_날_수와_최대_거리_읽기():
    assert parse_days("2박 3일로 바꿔줘", 3) == 3
    assert parse_days("4일로", 3) == 4
    assert parse_days("하루 더 늘려줘", 3) == 4
    assert parse_days("둘째 날 짧게", 3) is None
    assert mentions_days("3박 4일로") and not mentions_days("2일차가 길어")
    assert parse_max_km("하루 50km 이하로") == 50
    assert parse_max_km("50km 달렸어") is None
    assert trip_name(1) == "당일 일주" and trip_name(3) == "2박 3일"


def test_하루_최대_거리로_필요한_날_수():
    assert min_days(stops(), 25) == 2
    assert min_days(stops(), 15) == float("inf")   # 용두암→송악산 20km 를 나눌 곳이 없음
