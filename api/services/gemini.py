"""Gemini 에 묻고 JSON 으로 답을 받는 일. (자전거 AI 질문·일정이 함께 씁니다)

bike/api/ask.py 와 같은 방식입니다: 앞 모델이 바쁘거나 느리면 다음 모델로 넘어갑니다.
키는 api/.env 의 GEMINI_API_KEY 에만 있고, 화면(웹·앱)은 이 서버를 통해서만 AI 를 씁니다.
"""

import json

import httpx

from config import settings
from services import ai_limit

# 2026-11-30 bike/ 에서 확인: 3.5-flash-lite 가 3~5초로 가장 빨라 먼저 씁니다.
MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"]
URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class AiUnavailable(Exception):
    """키가 없거나 모든 모델이 실패함 → 부르는 쪽이 "자동 답변" 으로 바꿉니다."""


class AiLimited(AiUnavailable):
    """사용량 한도에 걸림. notice 는 화면에 보여 줄 까닭입니다. (자동 답변은 그대로 줌)"""

    def __init__(self, notice: str):
        super().__init__("limit")
        self.notice = notice


def models_to_try() -> list[str]:
    first = settings.bike_gemini_model
    return ([first] if first else []) + [m for m in MODELS if m != first]


def ask_json(system: str, text: str, timeout: float = 10, *, limit) -> tuple[dict, str]:
    """(답 dict, 답한 모델 이름). 실패하면 AiUnavailable, 사용량 한도면 AiLimited.

    limit: "써도 되나?" 를 묻는 함수 (deps.get_ai_limit). 일부러 기본값을 두지 않았습니다 — 빠뜨리면 바로 오류가 나게.
    키가 없을 때는 AI 를 안 부르니 세지 않습니다.
    """
    if not settings.gemini_api_key:
        raise AiUnavailable("no_key")
    reason = limit()
    if reason != "ok":
        raise AiLimited(ai_limit.MESSAGES[reason])
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": text}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
    }
    for model in models_to_try():
        try:
            # 키는 주소가 아니라 머리글에 넣습니다. 주소는 기록(로그)에 남기 쉽기 때문입니다.
            res = httpx.post(URL.format(model=model), json=body, timeout=timeout,
                             headers={"x-goog-api-key": settings.gemini_api_key})
            if res.status_code in (400, 401, 403):
                print(f"[AI] {model} 오류 {res.status_code}", flush=True)
                break  # 키가 틀렸거나 막힘 — 모델을 바꿔도 같으므로 멈춤
            res.raise_for_status()
            text_out = res.json()["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text_out), model
        except Exception as e:  # 시간 초과·바쁨(503)·형식이 틀린 답 → 다음 모델
            # 응답 본문에 키가 섞일 수 있어 종류만 남깁니다.
            print(f"[AI] {model} 실패: {type(e).__name__}", flush=True)
    raise AiUnavailable("ai_failed")
