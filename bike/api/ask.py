"""AI 질문 주소 /api/ask — Gemini 에 묻고 {answer, refs} 를 돌려줍니다.

같은 코드를 두 곳에서 씁니다.
  - Vercel: 이 파일이 "서버리스 함수"가 됩니다. (Vercel 은 api/ 폴더의 .py 를 주소로 만듭니다)
            키는 Vercel 프로젝트 설정의 환경 변수 GEMINI_API_KEY 에 넣습니다.
  - 내 컴퓨터: server.py 가 handle_ask() 를 불러 씁니다. 키는 저장소의 api/.env 에서 읽습니다.

파이썬 기본 기능만 써서, 따로 설치할 것이 없습니다.
"""

import json
import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler

try:  # 내 컴퓨터(server.py)에서는 bike 폴더 기준으로, Vercel 에서는 같은 폴더의 파일로 불러옵니다.
    from api._limit import blocked, check, client_ip
except ImportError:
    from _limit import blocked, check, client_ip

# 앞에서부터 차례로 써 보고, 바쁘거나(503) 느리면 다음 모델로 넘어갑니다.
# 2026-11-30 확인: gemini-3.8-flash 는 60초 동안 답이 없었음. 배포 주소에서는 3.5-flash 가 자주 10초를 넘겼고,
# 3.5-flash-lite 는 3~5초에 사이트 자료를 잘 반영해 답해서 lite 를 먼저 씁니다.
# 다른 모델을 먼저 쓰고 싶으면 환경 변수 BIKE_GEMINI_MODEL 에 이름을 넣습니다.
MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash"]
TRY_TIMEOUT = 10     # 모델 하나를 기다리는 시간(초) — 넘으면 다음 모델로
MAX_QUESTION = 200    # 질문 글자 수 제한 — 긴 글로 AI 비용을 키우지 못하게
MAX_FACTS = 30_000    # 화면이 보내는 사이트 자료 크기 제한

# 답은 Gemini 가 아는 것으로 자유롭게 하고, 사이트 자료(FACTS)는 "더 볼 곳"을 고르는 데 씁니다.
# (사이트 자료에 없는 질문도 답할 수 있게 — 2026-11-30 요청으로 바꿈)
SYSTEM_PROMPT = """너는 제주 자전거 일주를 잘 아는 친절한 여행 도우미다.
- 질문에 네가 아는 지식으로 자유롭게, 한국어 3~5문장으로 답한다. 자전거 여행자에게 실제로 도움이 되는 팁을 준다.
- 아래 FACTS 는 참고 자료다. 질문과 관련 있으면 FACTS 의 숫자(거리·고도·경사·시간)를 답에 자연스럽게 섞는다.
- FACTS 에 없는 질문이면 FACTS 는 무시하고 네 지식으로만 답한다. 일반적으로 알려진 내용(어디에 많은지, 보통 어떻게 하는지)은 구체적으로 알려 준다.
- 답에는 "사이트", "자료", "FACTS", "정보가 없" 같은 말을 절대 쓰지 않는다. 자료가 있고 없음을 언급하지 말고 바로 본론을 말한다.
- 확실하지 않은 세부 사항(가게 이름, 가격, 운영 시간 등)만 "출발 전 확인해 보세요" 처럼 짧게 덧붙인다.
- refs 에는 이 질문을 한 사람이 사이트에서 이어서 보면 좋을 FACTS 항목의 id 를 관련도 순으로 최대 4개 넣는다. 질문과 조금이라도 이어지는 항목을 고르고, FACTS 에 없는 id 는 넣지 않는다.
- 반드시 JSON 한 개로만 답한다: {"answer": "...", "refs": ["id", ...]}"""


def gemini_json(system: str, text: str, key: str, model: str, timeout: float = TRY_TIMEOUT) -> dict:
    """Gemini 에 묻고 JSON 으로 받은 답을 dict 로 돌려줍니다. (/api/ask 와 /api/plan 이 함께 씁니다)"""
    body = {
        "systemInstruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": text}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
    }
    request = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode("utf-8"),
        # 키는 주소(URL)가 아니라 머리글에 넣습니다. 주소는 기록에 남기 쉽기 때문입니다.
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        data = json.loads(response.read().decode("utf-8"))
    return json.loads(data["candidates"][0]["content"]["parts"][0]["text"])


def models_to_try(model: str) -> list[str]:
    """환경 변수로 고른 모델을 먼저, 그다음 기본 목록 순서."""
    return ([model] if model else []) + [m for m in MODELS if m != model]


def ask_gemini(question: str, facts: str, key: str, model: str) -> dict:
    result = gemini_json(SYSTEM_PROMPT, f"FACTS:\n{facts}\n\n질문: {question}", key, model)
    answer = str(result.get("answer", "")).strip()
    refs = [str(r) for r in result.get("refs", []) if isinstance(r, (str, int))][:5]
    if not answer:
        raise ValueError("empty answer")
    return {"answer": answer, "refs": refs, "source": "ai", "model": model}


def handle_ask(raw: bytes, key: str, model: str, limit) -> tuple[int, dict]:
    """요청 본문을 받아 (상태 코드, 돌려줄 내용) 을 만듭니다. 키가 없으면 503 — 화면이 자동 답변으로 바꿉니다.

    limit: AI 를 부르기 직전에 "써도 되나?" 를 묻는 함수. 'ok' 가 아니면 AI 를 부르지 않고 막습니다.
    (잘못된 요청은 먼저 걸러서, 한도를 쓰지 않게 합니다)
    """
    if len(raw) > MAX_FACTS + 2_000:
        return 413, {"error": "too_large"}
    try:
        payload = json.loads(raw.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return 400, {"error": "bad_request"}
    question = str(payload.get("question", "")).strip()[:MAX_QUESTION]
    facts = str(payload.get("facts", ""))[:MAX_FACTS]
    if not question:
        return 400, {"error": "empty_question"}
    if not key:
        return 503, {"error": "no_key"}
    reason = limit()
    if reason != "ok":
        return blocked(reason)
    for m in models_to_try(model):
        try:
            return 200, ask_gemini(question, facts, key, m)
        except urllib.error.HTTPError as e:
            print(f"[AI] {m} 오류 {e.code}", flush=True)  # 응답 본문에 키가 섞일 수 있어 코드만 남깁니다.
            if e.code in (400, 401, 403):
                break  # 키가 틀렸거나 막힌 경우 — 다른 모델로 바꿔도 같으므로 멈춤
        except Exception as e:  # 시간 초과, 네트워크 끊김, 형식이 틀린 답 등 → 다음 모델
            print(f"[AI] {m} 실패: {type(e).__name__}", flush=True)
    return 502, {"error": "ai_failed"}


def vercel_limit(h: BaseHTTPRequestHandler):
    """Vercel 에서 쓰는 사용량 확인 함수. (DB 주소·키는 Vercel 프로젝트 환경 변수에서)"""
    ip = client_ip(h.headers, h.client_address[0] if h.client_address else "")
    return lambda: check(ip, os.getenv("SUPABASE_URL", ""), os.getenv("SUPABASE_SERVICE_ROLE_KEY", ""))


def send_json(h: BaseHTTPRequestHandler, status: int, body: dict) -> None:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    h.send_response(status)
    h.send_header("Content-Type", "application/json; charset=utf-8")
    h.send_header("Content-Length", str(len(data)))
    h.end_headers()
    h.wfile.write(data)


class handler(BaseHTTPRequestHandler):
    """Vercel 이 부르는 이름입니다. (이름이 꼭 소문자 handler 여야 합니다)"""

    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        status, body = handle_ask(raw, os.getenv("GEMINI_API_KEY", ""), os.getenv("BIKE_GEMINI_MODEL", ""), vercel_limit(self))
        send_json(self, status, body)
