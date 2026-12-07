"""구간 추천 /bike/segments/{id}/recommend — 대표 4곳(AI, 없으면 무작위), 가게는 대표가 안 되고 맨 뒤, AI 가 지어낸 곳은 버림."""

import random

import pytest

from services import bike_spots_ai, gemini
from tests.fakes import BIKE_SPOTS

CAFE = {**BIKE_SPOTS[2], "id": "S009", "name": "카페 바당", "kind": "카페", "rider_tip": "커피 한 잔", "ord": 9}
SEG2 = [dict(BIKE_SPOTS[1]), dict(BIKE_SPOTS[2]), dict(CAFE)]   # 산방산(오름) · 중문색달(해변) · 카페
# 대표 4곳을 고를 만큼 많은 구간: 가게가 아닌 곳 6곳(새로 더한 곳처럼 라이더 한마디가 빈 곳 포함) + 카페
MANY = [{**BIKE_SPOTS[1], "id": f"N{i}", "name": f"해변{i}", "rider_tip": "" if i % 2 else f"한마디{i}",
         "description": f"설명{i}", "ord": i} for i in range(6)] + [dict(CAFE)]


def seg_with(repo, monkeypatch, spots):
    monkeypatch.setattr(repo, "list_bike_spots", lambda segment_id=None, kind=None: [dict(s) for s in spots] if segment_id == 2 else [])


@pytest.fixture
def with_cafe(repo, monkeypatch):
    seg_with(repo, monkeypatch, SEG2)


@pytest.fixture
def many(repo, monkeypatch):
    seg_with(repo, monkeypatch, MANY)


def test_무작위_대표는_가게가_아닌_곳에서_4곳():
    seen = set()
    for seed in range(40):
        got = bike_spots_ai.pick_random(MANY, random.Random(seed))
        assert len(got) == 4 and len({s["id"] for s in got}) == 4
        seen |= {s["id"] for s in got}
    assert "S009" not in seen and seen == {f"N{i}" for i in range(6)}  # 카페는 한 번도, 나머지는 모두 뽑힘


def test_다른_곳_추천받기는_방금_본_곳들을_뺀다():
    for seed in range(20):
        got = {s["id"] for s in bike_spots_ai.pick_random(MANY, random.Random(seed), exclude={"N0", "N1"})}
        assert not got & {"N0", "N1"}
    # 빼면 4곳이 안 되면 뺐던 곳으로 채움
    got = bike_spots_ai.pick_random(MANY, random.Random(0), exclude={"N0", "N1", "N2", "N3"})
    assert len(got) == 4 and {"N4", "N5"} <= {s["id"] for s in got}
    # 곳이 적으면 있는 만큼
    assert len(bike_spots_ai.pick_random(SEG2, random.Random(0))) == 2


def test_키가_없으면_무작위_4곳과_라이더_한마디_없으면_설명(client, many):
    body = client.get("/bike/segments/2/recommend").json()
    assert body["source"] == "local"
    picks = body["picks"]
    assert len(picks) == 4 and body["landmark"]["id"] == picks[0]["id"]
    for p in picks:
        assert p["reason"] == (p["rider_tip"] or p["description"])
    more_ids = [s["id"] for s in body["more"]]
    assert more_ids[:3] == [p["id"] for p in picks[1:]]   # 대표 나머지 3곳이 앞에
    assert more_ids[-1] == "S009" and len(more_ids) == 6    # 가게는 맨 뒤, landmark 만 빠짐


def test_곳이_적은_구간도_예전처럼(client, with_cafe):
    body = client.get("/bike/segments/2/recommend").json()
    assert {p["id"] for p in body["picks"]} == {"S002", "S003"}
    assert [s["id"] for s in body["more"]][-1] == "S009" and len(body["more"]) == 2


def test_AI_가_대표와_순서를_정하고_가게와_지어낸_곳은_버린다(client, many, monkeypatch):
    def fake(system, text, timeout=10, **_):  # limit 등은 받기만 함
        assert "대표 후보" in text and "N0" not in text and "S009" not in text  # 뺄 곳·가게는 AI 에게 안 보냄
        return {"picks": [{"id": "S009", "reason": "가게라 버려야 함"}, {"id": "N3", "reason": "바람 피하기"},
                          {"id": "S777", "reason": "지어낸 곳"}, {"id": "N3", "reason": "같은 곳 두 번"},
                          {"id": "N5", "reason": "노을"}],
                "more": [{"id": "N2", "reason": "숨 고르기"}, {"id": "S009", "reason": "커피 한 잔"}]}, "가짜-모델"

    monkeypatch.setattr(gemini, "ask_json", fake)
    body = client.get("/bike/segments/2/recommend", params={"exclude": "N0"}).json()
    assert body["source"] == "ai" and body["model"] == "가짜-모델"
    ids = [p["id"] for p in body["picks"]]
    assert ids[:2] == ["N3", "N5"] and len(ids) == 4 and "S009" not in ids and "N0" not in ids  # 모자란 2곳은 무작위로 채움
    assert body["picks"][0]["reason"] == "바람 피하기"
    more = [(s["id"], s["reason"]) for s in body["more"]]
    assert more[-1] == ("S009", "커피 한 잔")  # 나머지 곳 이유는 AI 가 아니라 라이더 한마디


def test_AI_에게는_후보_12곳만_보낸다(client, repo, monkeypatch):
    big = [{**BIKE_SPOTS[1], "id": f"B{i:02d}", "name": f"곳{i}", "ord": i} for i in range(30)]
    seg_with(repo, monkeypatch, big)
    sent = {}

    def fake(system, text, timeout=10, **_):
        sent["lines"] = [ln for ln in text.splitlines() if ln.startswith("B")]
        return {"picks": [{"id": sent["lines"][0].split()[0], "reason": "좋음"}]}, "가짜"

    monkeypatch.setattr(gemini, "ask_json", fake)
    body = client.get("/bike/segments/2/recommend").json()
    assert len(sent["lines"]) == bike_spots_ai.AI_SAMPLE
    assert len(body["picks"]) == 4 and len(body["more"]) == 29   # 화면에 보이는 곳 수는 그대로


def test_없는_구간은_404_쉼터가_없는_구간은_빈_추천(client):
    assert client.get("/bike/segments/99/recommend").status_code == 404
    body = client.get("/bike/segments/3/recommend").json()
    assert body["landmark"] is None and body["more"] == [] and body["picks"] == []
