"""구간 추천 /bike/segments/{id}/recommend — 무작위 랜드마크, 가게는 맨 뒤, AI 가 지어낸 곳은 버림."""

import random

import pytest

from services import bike_spots_ai, gemini
from tests.fakes import BIKE_SPOTS

CAFE = {**BIKE_SPOTS[2], "id": "S009", "name": "카페 바당", "kind": "카페", "rider_tip": "커피 한 잔", "ord": 9}
SEG2 = [dict(BIKE_SPOTS[1]), dict(BIKE_SPOTS[2]), dict(CAFE)]   # 산방산(오름) · 중문색달(해변) · 카페


@pytest.fixture
def with_cafe(repo, monkeypatch):
    """2구간에 카페 한 곳을 더한 가짜 DB."""
    monkeypatch.setattr(repo, "list_bike_spots", lambda segment_id=None, kind=None: [dict(s) for s in SEG2] if segment_id == 2 else [])
    return repo


def test_랜드마크는_가게가_아닌_곳에서_무작위로():
    seen = {bike_spots_ai.pick_landmark(SEG2, random.Random(seed))["id"] for seed in range(40)}
    assert seen == {"S002", "S003"}   # 카페(S009)는 한 번도 뽑히지 않음, 두 곳 모두 뽑힘


def test_다른_곳_추천받기는_방금_본_곳을_뺀다():
    for seed in range(20):
        assert bike_spots_ai.pick_landmark(SEG2, random.Random(seed), exclude="S002")["id"] == "S003"
    # 후보가 하나뿐이면 그대로
    assert bike_spots_ai.pick_landmark(SEG2[:1], random.Random(0), exclude="S002")["id"] == "S002"


def test_키가_없으면_라이더_한마디로_추천하고_가게는_맨_뒤(client, with_cafe):
    body = client.get("/bike/segments/2/recommend").json()
    assert body["source"] == "local"
    assert body["landmark"]["id"] in {"S002", "S003"}
    assert body["landmark"]["reason"] == body["landmark"]["rider_tip"]
    assert [s["id"] for s in body["more"]][-1] == "S009"
    assert len(body["more"]) == 2


def test_AI_가_이유와_순서를_정하고_지어낸_곳은_버린다(client, with_cafe, monkeypatch):
    def fake(system, text, timeout=10, **_):  # limit 등은 받기만 함
        assert "무작위로 뽑힘" in text and "카페 바당" in text
        # 카페를 맨 앞에, 없는 곳(S777)까지 넣어 봄
        return {"reason": "바람을 피해 쉬기 좋아요", "more": [
            {"id": "S009", "reason": "커피 한 잔 쉬어 가기"}, {"id": "S777", "reason": "지어낸 곳"},
            {"id": "S002", "reason": "오르막 전 숨 고르기"}, {"id": "S003", "reason": "땀 식히기"}]}, "가짜-모델"

    monkeypatch.setattr(gemini, "ask_json", fake)
    body = client.get("/bike/segments/2/recommend", params={"exclude": "S002"}).json()
    assert body["source"] == "ai" and body["model"] == "가짜-모델"
    assert body["landmark"]["id"] == "S003" and body["landmark"]["reason"] == "바람을 피해 쉬기 좋아요"
    assert [(s["id"], s["reason"]) for s in body["more"]] == [("S002", "오르막 전 숨 고르기"), ("S009", "커피 한 잔 쉬어 가기")]


def test_없는_구간은_404_쉼터가_없는_구간은_빈_추천(client):
    assert client.get("/bike/segments/99/recommend").status_code == 404
    body = client.get("/bike/segments/3/recommend").json()
    assert body["landmark"] is None and body["more"] == []
