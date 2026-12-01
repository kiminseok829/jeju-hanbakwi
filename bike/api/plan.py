"""AI 일정 주소 /api/plan — 대화로 받은 요청에 맞춰 Gemini 가 일주 일정을 짜거나 고칩니다.

ask.py 와 같은 방식입니다. Vercel 에서는 이 파일이 /api/plan 이 되고, 내 컴퓨터에서는 server.py 가 handle_plan() 을 부릅니다.
AI 가 돌려준 일정은 화면(plan-core.js 의 normalizeAiPlan)이 한 번 더 검사합니다.
  - 하루는 인증센터에서만 끝나고, km 는 AI 가 아니라 화면이 공식 거리로 다시 셉니다.
  - 쉼터는 그날 지나는 구간에 실제로 있는 것만 남깁니다. (AI 가 지어낸 곳은 버림)
"""

import json
import os
import urllib.error
from http.server import BaseHTTPRequestHandler

try:  # 내 컴퓨터(server.py)에서는 bike 폴더 기준으로 불러옵니다.
    from api.ask import gemini_json, models_to_try, send_json
except ImportError:  # Vercel 에서는 같은 폴더의 파일로 불러옵니다.
    from ask import gemini_json, models_to_try, send_json

PLAN_TIMEOUT = 20      # 일정은 답이 길어 질문보다 조금 더 기다립니다(초)
MAX_MESSAGE = 300      # 사용자 말 글자 수 제한
MAX_FACTS = 20_000     # 화면이 보내는 자료 크기 제한
MAX_HISTORY = 8        # 앞 대화는 최근 8개만

SYSTEM_PROMPT = """너는 제주 자전거 일주(234km, 인증센터 10곳) 일정을 짜 주는 친절한 도우미다.
FACTS 에 인증센터·구간·쉼터 자료와 지금 일정이 있다. 사용자의 말에 맞춰 일정을 새로 짜거나 고친다.

규칙
- 일정은 출발 인증센터에서 시작해 달리는 순서대로 한 바퀴 돌아 출발 인증센터로 돌아온다.
- 하루는 반드시 인증센터에서 끝난다. days[i].to 는 그날 도착하는 인증센터 번호이고, 달리는 순서대로 점점 멀어져야 하며 마지막 날 to 는 출발 인증센터 번호다.
- 날 수는 사용자가 바꾸라고 하지 않으면 FACTS 의 날 수를 지킨다. 사용자가 늘리거나 줄이라고 하면 그만큼 바꾼다(2~6일).
- FACTS 의 "지금 일정" 은 하루 거리를 고르게 나눠 둔 것이다. 사용자가 거리·날 수·묵을 곳을 바꾸라고 하지 않으면 각 날의 to 를 그대로 두고 spots·tip·stay 만 채우거나 고친다.
- 사용자가 바꾸라고 하면 "출발점에서 누적 km" 로 계산해서, 원하는 쪽(어느 날을 짧게, 어디서 묵기 등)을 먼저 따른다. 그 대신 늘어난 거리는 한 날에 몰지 말고 나머지 날들에 고르게 나눈다(두 인증센터 누적 km 의 차가 그날 거리).
- spots 에는 그날 지나는 구간의 쉼터 id 만 1~3개 넣는다. FACTS 에 없는 장소는 절대 만들지 않는다. 사용자의 취향(카페, 해변 등)이 있으면 그 분류를 고른다.
- tip 은 그날을 위한 한 문장 조언(오르막·바람·점심 등), stay 는 도착 인증센터 근처 묵을 동네를 짧게(예: "모슬포항 근처").
- reply 는 무엇을 왜 바꿨는지 한국어 1~3문장. 사용자가 일정과 상관없는 것을 물으면 짧게 답하고 일정은 그대로 둔다.
- 반드시 JSON 한 개로만 답한다: {"reply": "...", "days": [{"to": 3, "spots": ["S033"], "tip": "...", "stay": "..."}]}"""


def handle_plan(raw: bytes, key: str, model: str) -> tuple[int, dict]:
    """요청 본문 → (상태 코드, 돌려줄 내용). 키가 없으면 503, AI 가 모두 실패하면 502."""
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

    talk = "\n".join(
        f"{'사용자' if h.get('role') == 'user' else '도우미'}: {str(h.get('text', ''))[:MAX_MESSAGE]}"
        for h in history[-MAX_HISTORY:] if isinstance(h, dict)
    )
    text = f"FACTS:\n{facts}\n\n앞 대화:\n{talk or '(없음)'}\n\n사용자: {message}"

    for m in models_to_try(model):
        try:
            result = gemini_json(SYSTEM_PROMPT, text, key, m, timeout=PLAN_TIMEOUT)
            days = result.get("days")
            if not isinstance(days, list) or not days:
                raise ValueError("no days")
            return 200, {"reply": str(result.get("reply", "")).strip()[:400], "days": days[:6], "model": m}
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
        status, body = handle_plan(raw, os.getenv("GEMINI_API_KEY", ""), os.getenv("BIKE_GEMINI_MODEL", ""))
        send_json(self, status, body)
