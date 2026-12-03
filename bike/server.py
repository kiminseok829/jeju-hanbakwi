"""내 컴퓨터에서 자전거 일주 안내 페이지를 띄우는 작은 서버입니다.

왜 서버가 필요한가?
  AI(Gemini) 키를 화면 코드(app.js)에 넣으면 누구나 브라우저에서 키를 볼 수 있습니다.
  그래서 키는 api/.env 에만 두고, 서버가 키를 들고 AI 에 물어본 뒤 답만 화면에 돌려줍니다.
  AI 에 묻는 일은 api/ask.py(검색창)·api/plan.py(일정 만들기)에 있고, Vercel 에 올리면 그대로 /api/ask·/api/plan 주소가 됩니다.

실행:  python bike/server.py      →  http://localhost:5500
키:    저장소의 api/.env 에 있는 GEMINI_API_KEY (비어 있으면 화면이 "자동 답변"으로 대신 답합니다)
"""

import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from api._limit import check, client_ip
from api.ask import handle_ask, send_json
from api.plan import handle_plan

HERE = Path(__file__).parent
PORT = 5500


def read_env() -> dict:
    """저장소의 api/.env 를 읽습니다. (비밀 키는 이 프로젝트 규칙대로 api/.env 한 곳에만 둡니다)"""
    values = {}
    env_file = HERE.parent / "api" / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                name, value = line.split("=", 1)
                values[name.strip()] = value.strip()
    return values


def get_key_and_model() -> tuple[str, str]:
    env = read_env()
    key = env.get("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY", "")
    # api/.env 의 GEMINI_MODEL 은 본 서비스(일정 짜기)용이라, 자전거 페이지는 따로 BIKE_GEMINI_MODEL 을 봅니다.
    model = env.get("BIKE_GEMINI_MODEL") or os.getenv("BIKE_GEMINI_MODEL", "")
    return key, model


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(HERE), **kwargs)

    def do_GET(self):
        # 서버 파일과 숨김 파일은 화면에 내주지 않습니다.
        name = self.path.split("?")[0].rsplit("/", 1)[-1]
        if name.startswith(".") or name.endswith(".py"):
            self.send_error(404)
            return
        super().do_GET()

    def end_headers(self):
        # 브라우저가 옛 파일을 몇 시간씩 그냥 쓰지 않게, 매번 "바뀌었나?" 묻게 합니다.
        # (이 줄이 없으면 오래 안 고친 파일은 브라우저가 묻지도 않고 옛것을 보여 줘서
        #  bike/ 를 고쳐도 5500·3000 화면이 안 바뀐 것처럼 보였어요. 2026-12-03)
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_POST(self):
        # /api/ask: 검색창 AI 답변, /api/plan: 일정 만들기 창의 AI 대화
        handlers = {"/api/ask": handle_ask, "/api/plan": handle_plan}
        if self.path not in handlers:
            self.send_error(404)
            return
        raw = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        # 사용량 제한: 배포와 똑같이 DB(api/.env 의 SUPABASE_URL)에서 셉니다. 3000번(웹)을 거쳐 오면 x-forwarded-for 에 IP 가 옵니다.
        env = read_env()
        ip = client_ip(self.headers, self.client_address[0])
        limit = lambda: check(ip, env.get("SUPABASE_URL", ""), env.get("SUPABASE_SERVICE_ROLE_KEY", ""))
        status, body = handlers[self.path](raw, *get_key_and_model(), limit)
        send_json(self, status, body)


if __name__ == "__main__":
    has_key = bool(get_key_and_model()[0])
    print(f"http://localhost:{PORT}  (AI 키: {'있음' if has_key else '없음 → 자동 답변으로 동작'})", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
