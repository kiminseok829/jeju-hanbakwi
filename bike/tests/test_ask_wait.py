"""AI 질문(/api/ask)을 기다리는 방식 테스트.  실행: python -m unittest discover bike/tests

Gemini 는 부르지 않고 가짜로 바꿔 끼웁니다. (2026-12-08: lite 가 늦거나 붐비면 다음 모델 3.5-flash 가
생각하기 때문에 17~21초 걸려 10초 안에 못 답해, 화면이 늘 자동 답변이던 것을 고침)
"""

import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # bike 폴더에서 api 를 불러오려고

from api import ask  # noqa: E402


def body(**kw) -> bytes:
    return json.dumps(kw).encode("utf-8")


def http_error(code: int) -> urllib.error.HTTPError:
    return urllib.error.HTTPError("https://x", code, "err", {}, io.BytesIO(b""))


class FakeGemini:
    """ask_gemini 대신: 모델마다 정해 둔 결과(예외 또는 답)를 돌려주고, 받은 timeout 을 적어 둠."""

    def __init__(self, results: dict):
        self.results, self.calls = results, []

    def __call__(self, question, facts, key, model, timeout=None):
        self.calls.append((model, timeout))
        r = self.results[model]
        if isinstance(r, Exception):
            raise r
        return {"answer": r, "refs": [], "source": "ai", "model": model}


class AskWait(unittest.TestCase):
    def setUp(self):
        self._ask = ask.ask_gemini

    def tearDown(self):
        ask.ask_gemini = self._ask

    def run_ask(self, results):
        ask.ask_gemini = fake = FakeGemini(results)
        status, res = ask.handle_ask(body(question="힘들어?"), "k", "", lambda: "ok")
        return status, res, fake

    def test_lite_slow_then_flash_answers(self):
        status, res, fake = self.run_ask({"gemini-3.5-flash-lite": TimeoutError(), "gemini-3.5-flash": "답"})
        self.assertEqual((status, res["model"]), (200, "gemini-3.5-flash"))
        self.assertEqual([m for m, _ in fake.calls], ["gemini-3.5-flash-lite", "gemini-3.5-flash"])
        self.assertLessEqual(fake.calls[0][1], ask.ASK_TRY_MAX)  # 한 모델이 시간을 다 쓰지 않음

    def test_reason_for_screen(self):
        cases = [
            (TimeoutError(), TimeoutError(), "slow"),
            (urllib.error.URLError(TimeoutError()), TimeoutError(), "slow"),  # 연결하다 끊김
            (http_error(503), http_error(429), "busy"),
            (TimeoutError(), ValueError("형식이 틀린 답"), "error"),
        ]
        for lite, flash, why in cases:
            status, res, _ = self.run_ask({"gemini-3.5-flash-lite": lite, "gemini-3.5-flash": flash})
            self.assertEqual((status, res), (502, {"error": "ai_failed", "reason": why}), why)

    def test_bad_key_stops_at_first_model(self):
        status, res, fake = self.run_ask({"gemini-3.5-flash-lite": http_error(403), "gemini-3.5-flash": "답"})
        self.assertEqual((status, res["reason"], len(fake.calls)), (502, "error", 1))

    def test_total_wait_is_shared(self):
        # 첫 모델에서 시간이 거의 다 지나면 다음 모델은 남은 시간만 받고, 너무 적으면 부르지 않음
        clock = [0.0]
        real = ask.time.monotonic
        ask.time.monotonic = lambda: clock[0]

        def slow(*a, **kw):
            clock[0] += ask.ASK_TOTAL_WAIT - 2  # 남은 시간 2초 < ASK_TRY_MIN
            raise TimeoutError()

        try:
            ask.ask_gemini = slow
            status, res = ask.handle_ask(body(question="힘들어?"), "k", "", lambda: "ok")
        finally:
            ask.time.monotonic = real
        self.assertEqual((status, res["reason"]), (502, "slow"))


class GeminiConfig(unittest.TestCase):
    """질문(fast)일 때만 답 길이를 줄이고, 3.5-flash 만 생각하기를 끔 (lite 에 주면 400)."""

    def sent_config(self, model, fast):
        sent = {}

        class Resp(io.BytesIO):
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

        def fake_urlopen(req, timeout):
            sent.update(json.loads(req.data)["generationConfig"])
            text = json.dumps({"answer": "a", "refs": []})
            return Resp(json.dumps({"candidates": [{"content": {"parts": [{"text": text}]}}]}).encode())

        real = ask.urllib.request.urlopen
        ask.urllib.request.urlopen = fake_urlopen
        try:
            ask.gemini_json("s", "t", "k", model, timeout=5, fast=fast)
        finally:
            ask.urllib.request.urlopen = real
        return sent

    def test_flash_question_turns_thinking_off(self):
        self.assertEqual(self.sent_config("gemini-3.5-flash", True)["thinkingConfig"], {"thinkingBudget": 0})

    def test_lite_gets_no_thinking_setting(self):
        cfg = self.sent_config("gemini-3.5-flash-lite", True)
        self.assertNotIn("thinkingConfig", cfg)
        self.assertEqual(cfg["maxOutputTokens"], ask.ASK_MAX_TOKENS)

    def test_plan_is_unchanged(self):
        self.assertEqual(self.sent_config("gemini-3.5-flash", False), {"responseMimeType": "application/json", "temperature": 0.3})


if __name__ == "__main__":
    unittest.main()
