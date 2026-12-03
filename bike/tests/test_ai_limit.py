"""AI 사용량 제한 테스트.  실행: python -m unittest discover bike/tests

AI(Gemini)는 부르지 않습니다. 한도에 걸리면 AI 를 부르기 전에 막는지, 잘못된 요청은 한도를 쓰지 않는지 봅니다.
내 PC 의 DB(docker, localhost:54321)가 켜져 있으면 진짜 DB 로 "1분 6번째에 막힘" 도 확인합니다.
"""

import json
import sys
import unittest
import urllib.request
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # bike 폴더에서 api 를 불러오려고

from api import _limit, ask, plan  # noqa: E402

LOCAL_DB = "http://localhost:54321"
LOCAL_KEY = "local.dev.key"  # dev/docker-compose.yml 의 연습용 값 (진짜 비밀 키 아님)


def body(**kw) -> bytes:
    return json.dumps(kw).encode("utf-8")


class Counter:
    """limit 대신 넣는 가짜: 몇 번 불렸는지 세고, 정해 둔 답을 돌려줌."""

    def __init__(self, answer):
        self.answer, self.calls = answer, 0

    def __call__(self):
        self.calls += 1
        return self.answer


def no_ai(*args, **kwargs):
    raise AssertionError("한도에 걸렸는데 AI 를 불렀어요")


class LimitBlocksBeforeAi(unittest.TestCase):
    def setUp(self):
        # 혹시라도 AI 를 부르면 테스트가 실패하게 바꿔 둡니다.
        self._ask, self._plan = ask.ask_gemini, plan.gemini_json
        ask.ask_gemini = no_ai
        plan.gemini_json = no_ai

    def tearDown(self):
        ask.ask_gemini, plan.gemini_json = self._ask, self._plan

    def test_ask_blocked_each_reason(self):
        for reason in ("minute", "day", "total"):
            status, res = ask.handle_ask(body(question="힘들어?"), "k", "", Counter(reason))
            self.assertEqual(status, 429)
            self.assertEqual(res["reason"], reason)
            self.assertTrue(res["message"])  # 화면이 그대로 보여 줄 말

    def test_unavailable_is_503(self):
        status, res = ask.handle_ask(body(question="힘들어?"), "k", "", Counter("unavailable"))
        self.assertEqual((status, res["reason"]), (503, "unavailable"))

    def test_plan_blocked(self):
        status, res = plan.handle_plan(body(message="하루 더"), "k", "", Counter("day"))
        self.assertEqual((status, res["error"]), (429, "limit"))

    def test_bad_requests_do_not_use_limit(self):
        limit = Counter("ok")
        ask.handle_ask(b"not json", "k", "", limit)
        ask.handle_ask(body(question="  "), "k", "", limit)
        plan.handle_plan(body(message=""), "k", "", limit)
        ask.handle_ask(body(question="힘들어?"), "", "", limit)  # AI 키가 없으면 셀 필요 없음
        self.assertEqual(limit.calls, 0)


class LimitHelpers(unittest.TestCase):
    def test_no_db_settings_blocks(self):
        self.assertEqual(_limit.check("1.2.3.4", "", ""), "unavailable")
        # 배포에서 원인을 알 수 있게 짧은 까닭을 함께 돌려줌 (비밀 값은 없음)
        self.assertEqual(_limit.blocked("unavailable")[1]["detail"], "no_settings")

    def test_db_down_blocks(self):
        self.assertEqual(_limit.check("1.2.3.4", "http://127.0.0.1:9", "k", timeout=1), "unavailable")

    def test_ip_is_not_stored_as_is(self):
        who = _limit.who_of("1.2.3.4", "secret")
        self.assertNotIn("1.2.3.4", who)
        self.assertEqual(who, _limit.who_of("1.2.3.4", "secret"))  # 같은 사람은 늘 같은 칸
        self.assertNotEqual(who, _limit.who_of("1.2.3.5", "secret"))

    def test_base_url_accepts_rest_v1(self):
        for url in ("https://a.supabase.co", "https://a.supabase.co/", "https://a.supabase.co/rest/v1/", " https://a.supabase.co/rest/v1 "):
            self.assertEqual(_limit.base_url(url), "https://a.supabase.co")

    def test_client_ip(self):
        self.assertEqual(_limit.client_ip({"x-forwarded-for": "9.9.9.9, 10.0.0.1"}, "127.0.0.1"), "9.9.9.9")
        self.assertEqual(_limit.client_ip({}, "127.0.0.1"), "127.0.0.1")


def local_db_up() -> bool:
    try:
        urllib.request.urlopen(f"{LOCAL_DB}/rest/v1/", timeout=1)
        return True
    except Exception:
        return False


@unittest.skipUnless(local_db_up(), "내 PC 의 DB(docker)가 꺼져 있어 건너뜀")
class RealDb(unittest.TestCase):
    def test_sixth_call_in_a_minute_is_blocked(self):
        ip = f"test-{uuid.uuid4()}"  # 테스트마다 새 사람
        results = [_limit.check(ip, LOCAL_DB, LOCAL_KEY) for _ in range(_limit.PER_MINUTE + 1)]
        self.assertEqual(results[:-1], ["ok"] * _limit.PER_MINUTE)
        self.assertEqual(results[-1], "minute")


if __name__ == "__main__":
    unittest.main()
