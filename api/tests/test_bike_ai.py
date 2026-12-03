"""자전거 AI 주소 /bike/ask · /bike/plan. Gemini 는 가짜로 바꿔 끼우고, 키가 없을 때의 자동 답변도 봅니다."""

import pytest

from services import gemini


@pytest.fixture
def fake_ai(monkeypatch):
    """ai(답) 을 정하면 Gemini 대신 그 답을 돌려줍니다."""
    box = {}

    def ask_json(system, text, timeout=10, **_):  # limit 등은 받기만 함 (사용량 제한은 test_ai_limit.py 에서)
        box["text"] = text
        return box["answer"], "가짜-모델"

    monkeypatch.setattr(gemini, "ask_json", ask_json)
    return box


# ---------------------------------------------------------------- /bike/ask

def test_키가_없으면_자료로_계산한_자동_답변(client):
    res = client.post("/bike/ask", json={"question": "얼마나 힘들어?"})
    assert res.status_code == 200
    body = res.json()
    assert body["source"] == "local"
    assert "송악산 → 법환바당" in body["answer"]   # 가장 높은 구간(120m)
    assert body["refs"][0]["id"] == "section-profile"
    assert {"id": "seg-2", "kind": "구간"}.items() <= body["refs"][1].items()


def test_AI_답의_지어낸_항목은_버린다(client, fake_ai):
    fake_ai["answer"] = {"answer": "해변에서 쉬어 가세요.", "refs": ["spot-S001", "seg-99", "spot-S001"]}
    body = client.post("/bike/ask", json={"question": "쉬어 갈 해변"}).json()
    assert body["source"] == "ai" and body["model"] == "가짜-모델"
    assert [r["id"] for r in body["refs"]] == ["spot-S001"]
    assert body["refs"][0]["segment_id"] == 1
    assert "[spot-S003]" in fake_ai["text"]   # 사실 목록은 서버가 DB 에서 모아 보냄


def test_AI_가_항목을_못_고르면_자료로_고른_항목을_붙인다(client, fake_ai):
    fake_ai["answer"] = {"answer": "귤을 챙기세요.", "refs": []}
    body = client.post("/bike/ask", json={"question": "뭘 챙겨야 해?"}).json()
    assert body["source"] == "ai"
    assert "pack-1" in [r["id"] for r in body["refs"]]


def test_빈_질문은_422(client):
    assert client.post("/bike/ask", json={"question": ""}).status_code == 422


# ---------------------------------------------------------------- /bike/plan

def test_키가_없어도_말에서_날_수를_읽어_나눈다(client):
    body = client.post("/bike/plan", json={"message": "2박 3일로 해줘", "days": 2, "start": 1}).json()
    assert body["source"] == "local"
    assert body["trip_name"] == "2박 3일"
    assert [d["to_id"] for d in body["days"]] == ["C2", "C3", "C1"]
    assert all(d["tip"] for d in body["days"])   # 한마디가 비면 기본 한마디


def test_날_수를_말하지_않았는데_AI_가_날을_늘리면_원래_날_수로(client, fake_ai):
    fake_ai["answer"] = {"reply": "4일로 늘렸어요", "action": "rebalance", "days_count": 4, "days": []}
    body = client.post("/bike/plan", json={"message": "다시 고르게 나눠 줘", "days": 2, "start": 1}).json()
    assert len(body["days"]) == 2
    assert "4일로" not in body["reply"]   # 결과와 어긋난 AI 말은 서버가 고쳐 씀


def test_AI_한마디는_같은_날에_붙는다(client, fake_ai):
    fake_ai["answer"] = {"reply": "짰어요", "action": "keep", "days_count": 2,
                         "days": [{"to": "C2", "tip": "바다 보며 출발"}, {"to": "C1", "tip": "오르막 조심"}]}
    body = client.post("/bike/plan", json={"message": "이 조건으로 짜 줘", "days": 2, "start": 1, "auto": True}).json()
    assert body["reply"] == "짰어요"
    assert [d["tip"] for d in body["days"]] == ["바다 보며 출발", "오르막 조심"]


def test_하루_최대_거리를_말하면_되는_날_수로(client, fake_ai):
    fake_ai["answer"] = {"reply": "그대로 둘게요", "action": "keep", "days_count": 1, "days": []}
    body = client.post("/bike/plan", json={"message": "하루 25km 이하로", "days": 1, "start": 1}).json()
    assert [d["km"] for d in body["days"]] == [20, 20]
    assert "25km 이하" in body["reply"]


def test_나눌_수_없는_최대_거리는_솔직하게(client):
    body = client.post("/bike/plan", json={"message": "하루 5km 이하로", "days": 2, "start": 1}).json()
    assert len(body["days"]) == 2
    assert "나눌 수 없어요" in body["reply"]


def test_특정_날_도착지를_말하면_그날은_지킨다(client, fake_ai):
    # "첫날은 법환바당에서" → AI 가 C3 을 첫날로. 3일 일정이면 나머지 날을 고르게
    fake_ai["answer"] = {"reply": "법환바당에서 묵어요", "action": "custom", "days_count": 2,
                         "days": [{"to": "C3", "tip": "오르막 날"}, {"to": "C1", "tip": ""}]}
    body = client.post("/bike/plan", json={"message": "첫날은 법환바당에서 묵고 싶어", "days": 2, "start": 1,
                                           "current": [{"to_id": "C2"}, {"to_id": "C1"}]}).json()
    assert [d["to_name"] for d in body["days"]] == ["법환바당", "용두암"]
    assert body["days"][0]["tip"] == "오르막 날"
