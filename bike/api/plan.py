"""AI 일정 주소 /api/plan — 대화로 받은 요청에 맞춰 Gemini 가 일주 일정을 짜거나 고칩니다.

ask.py 와 같은 방식입니다. Vercel 에서는 이 파일이 /api/plan 이 되고, 내 컴퓨터에서는 server.py 가 handle_plan() 을 부릅니다.
AI 는 말의 종류(action)와 한마디를 정하고, 거리 나누기는 화면(plan-core.js)이 계산합니다.
  - keep: 나누기 그대로, rebalance: 화면이 days_count 일로 가장 고르게 다시 나눔, custom: AI 가 정한 도착지(검사 후)
  - AI 는 덧셈·나누기를 자주 틀려서(2026-12-01 실제로 "다시 나눴다" 며 그대로 두거나 표의 숫자를 안 따름) 이렇게 나눴습니다.
  - km 는 언제나 공식 거리로 다시 셉니다.
"""

import json
import os
import urllib.error
from http.server import BaseHTTPRequestHandler

try:  # 내 컴퓨터(server.py)에서는 bike 폴더 기준으로 불러옵니다.
    from api._limit import blocked
    from api.ask import gemini_json, models_to_try, send_json, vercel_limit
except ImportError:  # Vercel 에서는 같은 폴더의 파일로 불러옵니다.
    from _limit import blocked
    from ask import gemini_json, models_to_try, send_json, vercel_limit

PLAN_TIMEOUT = 20      # 일정은 답이 길어 질문보다 조금 더 기다립니다(초)
MAX_MESSAGE = 300      # 사용자 말 글자 수 제한
MAX_FACTS = 20_000     # 화면이 보내는 자료 크기 제한
MAX_HISTORY = 8        # 앞 대화는 최근 8개만

SYSTEM_PROMPT = """너는 제주 자전거 일주(234km, 인증센터 10곳) 일정을 짜 주는 친절한 도우미다.
FACTS 에 "멈출 수 있는 곳"(인증센터·쉼터·포구 등, 출발점에서 몇 km)·구간·지금 일정과, 화면이 미리 계산한 표가 있다.
원칙: 하루는 인증센터에서 끝낸다(기본 나누기). 단, 사용자가 세밀하게 조절해 달라고 하면 그때만 쉼터·포구에서도 끝낼 수 있다.
세밀한 조절 요청의 예: "하루 ○km 이하로", "○km 씩", "더 잘게/세밀하게/미세하게", "○○(쉼터·포구)에서 묵고 싶어", "인증센터 아니어도 돼".
날 수만 바꾸거나("4박 5일로", "하루 더"), "다시 고르게 나눠 줘" 는 세밀한 조절이 아니다 → 인증센터 기본 나누기.

먼저 사용자의 말이 어떤 종류인지 action 으로 고른다. 거리 계산은 화면이 하므로 너는 직접 더하거나 나누지 않는다.
- "keep": 하루 나누기는 그대로 두고 한마디만 쓰거나 고칠 때. (처음 일정 짜기, "한마디 다시 써 줘", 일정과 상관없는 질문 등)
- "rebalance": 날 수를 바꾸거나("4박 5일로", "하루 더"), 고르게 다시 나눠 달라거나("○일차가 길어", "다시 분배해 줘"), "하루 ○km 이하" 처럼 최대 거리를 말할 때.
  days_count 에 날 수(1 이상의 정수)만 정확히 넣는다. 날 수에는 제한이 없다(열흘·보름도 됨).
  fine: 사용자가 세밀한 조절을 요청했으면 true, 아니면 false. false 면 화면이 인증센터에서 끝나게 나누고, true 면 쉼터·포구까지 써서 나눈다.
  인증센터만으로 나눌 수 없는 날 수(인증센터 수보다 많은 날)는 화면이 알아서 쉼터·포구를 쓴다. 화면이 그 날 수에서 가장 긴 날이 가장 짧게 나눈다. 날 수는 FACTS 의 "날 수별 가장 고른 나누기" 를 보고 고른다.
  최대 거리 조건은 세밀한 조절이므로 fine=true 로 하고, FACTS 의 "하루 최대 거리 조건 → 필요한 날 수" 의 "세밀하게" 값을 본다. 표에 나온 날 수로 하고, 날 수가 바뀌면 그렇게 말한다(날이 늘어나도 괜찮다).
  "불가능" 이면(멈출 곳 사이가 더 멂) 일정은 그대로 두고(keep) reply 에 솔직하게 이유와 "멈출 곳 사이 가장 먼 간격" 을 말한다.
  고른 날 수의 나누기가 "지금 일정" 과 같으면 "이미 가장 고르게 나뉘어 있다" 고 말하고, 더 줄이려면 날 수를 늘려야 한다고 제안한다.
  사용자가 날 수("보름", "열흘", "15일")와 하루 거리를 함께 말하면 날 수를 먼저 따라 rebalance 하고, 거리는 표의 "가장 긴 날" 숫자로 얼마나 맞는지 솔직히 말한다.
  (예: 보름=15일, 열흘=10일, 일주일=7일. "15일" 은 14박 15일)
- "custom": 특정 날만 줄이거나 늘리기, "○○에서 묵고 싶어" 처럼 멈출 곳을 직접 정해야 할 때만. days 의 to 에 "멈출 수 있는 곳" 의 id 를 쓴다.
  사용자가 직접 말한 곳이 아니면 to 는 [인증센터] 중에서 고른다. 사용자가 쉼터·포구를 말했거나 세밀한 조절을 요청했을 때만 그 밖의 곳을 쓴다.
  각 곳의 km 를 보고 고르고, to 는 달리는 순서대로 점점 멀어지며 마지막 날 to 는 "한 바퀴 끝" 의 id 다. 날 수 제한은 없다. 나머지 날은 표를 참고해 너무 몰리지 않게 한다.

days: 날마다 {"to": 멈출 곳 id, "tip": 한마디}. keep·rebalance 에서는 FACTS 의 지금 일정 또는 표의 to 를 그대로 옮겨 적고 tip 을 쓴다. (화면이 to 를 다시 맞추므로 tip 이 중요)
tip 은 그날을 위한 짧은 한 문장 조언(오르막·바람·점심·쉬어 갈 곳·묵을 곳 등). 장소 이름은 FACTS 에 있는 곳만 쓰고, 없는 곳은 지어내지 않는다.
reply 는 무엇을 왜 바꿨는지(또는 왜 못 바꾸는지) 한국어 1~3문장. km 숫자는 FACTS 에 있는 숫자만 쓰고, 바꾸지 않았는데 바꿨다고 말하지 않는다.
일정 이름은 "1박 2일", "6박 7일" 처럼 FACTS 와 같은 방식으로 쓴다("7박 7일" 같은 틀린 이름 금지).
반드시 JSON 한 개로만 답한다: {"reply": "...", "action": "keep|rebalance|custom", "days_count": 7, "fine": false, "days": [{"to": "C3", "tip": "..."}]}"""


def handle_plan(raw: bytes, key: str, model: str, limit) -> tuple[int, dict]:
    """요청 본문 → (상태 코드, 돌려줄 내용). 키가 없으면 503, AI 가 모두 실패하면 502.
    limit: AI 를 부르기 직전에 "써도 되나?" 를 묻는 함수 (ask.py 의 handle_ask 와 같음). 한도를 넘으면 429."""
    if len(raw) > MAX_FACTS + 6_000:
        return 413, {"error": "too_large"}
    try:
        payload = json.loads(raw.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return 400, {"error": "bad_request"}
    message = str(payload.get("message", "")).strip()[:MAX_MESSAGE]
    facts = str(payload.get("facts", ""))[:MAX_FACTS]
    history = payload.get("history") if isinstance(payload.get("history"), list) else []
    if not message:
        return 400, {"error": "empty_message"}
    if not key:
        return 503, {"error": "no_key"}
    reason = limit()
    if reason != "ok":
        return blocked(reason)

    talk = "\n".join(
        f"{'사용자' if h.get('role') == 'user' else '도우미'}: {str(h.get('text', ''))[:MAX_MESSAGE]}"
        for h in history[-MAX_HISTORY:] if isinstance(h, dict)
    )
    text = f"FACTS:\n{facts}\n\n앞 대화:\n{talk or '(없음)'}\n\n사용자: {message}"

    for m in models_to_try(model):
        try:
            result = gemini_json(SYSTEM_PROMPT, text, key, m, timeout=PLAN_TIMEOUT)
            days = result.get("days")
            action = result.get("action") if result.get("action") in ("keep", "rebalance", "custom") else "custom"
            count = result.get("days_count")
            count = count if isinstance(count, int) and 1 <= count <= 200 else None  # 실제 상한(멈출 곳 수)은 화면이 맞춤
            if action == "rebalance" and count is None:
                action = "custom"  # 날 수가 없으면 다시 나눌 수 없으니 AI 가 정한 자리로
            if action != "rebalance" and (not isinstance(days, list) or not days):
                raise ValueError("no days")
            return 200, {"reply": str(result.get("reply", "")).strip()[:500], "action": action, "days_count": count,
                         "fine": result.get("fine") is True,
                         "days": days[:200] if isinstance(days, list) else [], "model": m}
        except urllib.error.HTTPError as e:
            print(f"[AI 일정] {m} 오류 {e.code}", flush=True)  # 응답 본문에 키가 섞일 수 있어 코드만 남깁니다.
            if e.code in (400, 401, 403):
                break
        except Exception as e:  # 시간 초과, 형식이 틀린 답 등 → 다음 모델
            print(f"[AI 일정] {m} 실패: {type(e).__name__}", flush=True)
    return 502, {"error": "ai_failed"}


class handler(BaseHTTPRequestHandler):
    """Vercel 이 부르는 이름입니다."""

    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        status, body = handle_plan(raw, os.getenv("GEMINI_API_KEY", ""), os.getenv("BIKE_GEMINI_MODEL", ""), vercel_limit(self))
        send_json(self, status, body)
