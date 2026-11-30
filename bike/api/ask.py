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

DEFAULT_MODEL = "gemini-3.8-flash"
MAX_QUESTION = 200    # 질문 글자 수 제한 — 긴 글로 AI 비용을 키우지 못하게
MAX_FACTS = 30_000    # 화면이 보내는 사이트 자료 크기 제한

SYSTEM_PROMPT = """너는 '제주 자전거 한 바퀴' 사이트의 안내원이다.
- 아래 FACTS(사이트에 실린 자료)만 근거로, 한국어 2~4문장으로 짧고 친절하게 답한다.
- 숫자(거리·고도·경사·시간)가 있으면 꼭 넣는다.
- FACTS 에 없는 것은 지어내지 말고 "사이트 자료에는 없어요" 라고 말한다.
- refs 에는 질문과 가장 관련 있는 FACTS 항목의 id 를 관련도 순으로 최대 5개 넣는다. FACTS 에 없는 id 는 넣지 않는다.
- 반드시 JSON 한 개로만 답한다: {"answer": "...", "refs": ["id", ...]}"""


def ask_gemini(question: str, facts: str, key: str, model: str) -> dict:
    body = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": f"FACTS:\n{facts}\n\n질문: {question}"}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
    }
    request = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode("utf-8"),
        # 키는 주소(URL)가 아니라 머리글에 넣습니다. 주소는 기록에 남기 쉽기 때문입니다.
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        data = json.loads(response.read().decode("utf-8"))

    text = data["candidates"][0]["content"]["parts"][0]["text"]
    result = json.loads(text)
    answer = str(result.get("answer", "")).strip()
    refs = [str(r) for r in result.get("refs", []) if isinstance(r, (str, int))][:5]
    if not answer:
        raise ValueError("empty answer")
    return {"answer": answer, "refs": refs, "source": "ai", "model": model}


def handle_ask(raw: bytes, key: str, model: str) -> tuple[int, dict]:
    """요청 본문을 받아 (상태 코드, 돌려줄 내용) 을 만듭니다. 키가 없으면 503 — 화면이 자동 답변으로 바꿉니다."""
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
    try:
        return 200, ask_gemini(question, facts, key, model or DEFAULT_MODEL)
    except urllib.error.HTTPError as e:
        print(f"[AI] Gemini 오류 {e.code}", flush=True)  # 응답 본문에 키가 섞일 수 있어 코드만 남깁니다.
    except Exception as e:  # 네트워크 끊김, 형식이 틀린 답 등
        print(f"[AI] 실패: {type(e).__name__}", flush=True)
    return 502, {"error": "ai_failed"}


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
        status, body = handle_ask(raw, os.getenv("GEMINI_API_KEY", ""), os.getenv("GEMINI_MODEL", ""))
        send_json(self, status, body)
