"""AI 사용량 제한. 한도에 걸리면 AI(Gemini)를 부르지 않고 자동 답변 + 까닭(notice)을 주는지 봅니다.

진짜 Gemini 대신 httpx.post 를 가짜로 바꿔, AI 를 불렀는지 셉니다. 사용량은 가짜 DB(FakeRepo.take_ai_quota)가 답합니다.
"""

import json

import pytest

from config import settings
from services import ai_limit, gemini


class FakeResponse:
    status_code = 200

    def __init__(self, answer: dict):
        self._answer = answer

    def raise_for_status(self):
        pass

    def json(self):
        return {"candidates": [{"content": {"parts": [{"text": json.dumps(self._answer, ensure_ascii=False)}]}}]}


@pytest.fixture
def ai_calls(monkeypatch):
    """AI 키가 있는 것처럼 하고, Gemini 를 부를 때마다 셉니다."""
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    calls = []

    def post(url, **kwargs):
        calls.append(url)
        return FakeResponse({"answer": "바람은 북서풍이 세요.", "refs": [], "reason": "쉬어 가기 좋아요", "more": [],
                             "reply": "짰어요", "action": "keep", "days": []})

    monkeypatch.setattr(gemini.httpx, "post", post)
    return calls


def test_한도_안이면_AI_가_답하고_한_번_센다(client, repo, ai_calls):
    body = client.post("/bike/ask", json={"question": "바람?"}).json()
    assert body["source"] == "ai" and body["notice"] is None
    assert len(ai_calls) == 1 and len(repo.quota_calls) == 1


@pytest.mark.parametrize("reason", ["minute", "day", "total"])
def test_한도에_걸리면_AI_를_안_부르고_자동_답변과_까닭(client, repo, ai_calls, reason):
    repo.quota_answer = reason
    body = client.post("/bike/ask", json={"question": "얼마나 힘들어?"}).json()
    assert body["source"] == "local" and body["answer"]       # 자동 답변은 그대로 줌
    assert body["notice"] == ai_limit.MESSAGES[reason]
    assert ai_calls == []


def test_일정도_한도면_거리로만_나누고_까닭을_말한다(client, repo, ai_calls):
    repo.quota_answer = "day"
    body = client.post("/bike/plan", json={"message": "4박 5일로"}).json()
    assert body["source"] == "local" and body["notice"] == ai_limit.MESSAGES["day"]
    assert body["reply"].startswith(ai_limit.MESSAGES["day"])
    assert len(body["days"]) >= 1 and ai_calls == []


def test_구간_추천도_한도면_라이더_한마디로(client, repo, ai_calls):
    repo.quota_answer = "minute"
    body = client.get("/bike/segments/2/recommend").json()
    assert body["source"] == "local" and body["notice"] == ai_limit.MESSAGES["minute"]
    assert body["landmark"]["reason"] == body["landmark"]["rider_tip"]
    assert ai_calls == []


def test_DB_가_답하지_않으면_막는다(client, repo, ai_calls):
    repo.quota_answer = "error"
    body = client.post("/bike/ask", json={"question": "바람?"}).json()
    assert body["notice"] == ai_limit.MESSAGES["unavailable"] and ai_calls == []


def test_AI_키가_없거나_잘못된_요청은_세지_않는다(client, repo):
    client.post("/bike/ask", json={"question": "바람?"})       # 키 없음 (conftest 가 비워 둠)
    client.post("/bike/ask", json={"question": ""})             # 422
    assert repo.quota_calls == []


def test_사람마다_따로_세고_IP_는_그대로_저장하지_않는다(client, repo, ai_calls):
    client.post("/bike/ask", json={"question": "바람?"}, headers={"x-forwarded-for": "1.2.3.4"})
    client.post("/bike/ask", json={"question": "바람?"}, headers={"x-forwarded-for": "5.6.7.8, 10.0.0.1"})
    first, second = repo.quota_calls
    assert first != second
    assert "1.2.3.4" not in first and "5.6.7.8" not in second
