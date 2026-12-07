"""AI 사용량 제한 — /api/ask·/api/plan 이 AI 를 부르기 직전에 "써도 되나?" 를 묻습니다.

왜 필요한가?
  누군가 AI 주소를 수천 번 부르면 AI 할당량·요금이 바닥나 다른 사람이 못 씁니다.
  보통 이용자는 느끼지 못하게 넉넉히 두고, 짧은 시간에 몰아 부르는 것만 막습니다.

어떻게 세나?
  Vercel 서버는 요청마다 새로 켜져 메모리에 숫자를 기억하지 못합니다.
  그래서 Supabase 의 ai_take() 함수(supabase/migrations/005_ai_usage.sql)가 DB 에서 셉니다.

이름이 _ 로 시작하는 까닭: Vercel 은 api/ 의 .py 를 주소로 만드는데, _ 로 시작하는 파일은 주소로 만들지 않습니다.
"""

import hashlib
import hmac
import json
import urllib.error
import urllib.request

# (2026-12-07 사용자: 같은 IP 하루 30번에 걸려 "자동 답변" 이 자주 떠서 올림. 실제 상한은 Gemini 무료 할당량) — api/services/ai_limit.py 와 같은 값
PER_MINUTE = 10      # 한 사람(IP)당 1분에
PER_DAY = 300        # 한 사람(IP)당 하루에
TOTAL_PER_DAY = 3000  # 사이트 전체 하루에 — 여러 IP 로 공격해도 피해가 이 선을 넘지 않게

# 한도를 넘었을 때 화면에 보여 줄 말 (화면은 이 글을 그대로 씁니다)
MESSAGES = {
    "minute": "AI 에게 너무 빨리 물어봤어요. 1분쯤 뒤에 다시 해 주세요.",
    "day": "오늘 AI 를 쓸 수 있는 횟수를 다 썼어요. 내일 다시 이용해 주세요.",
    "total": "오늘 사이트 전체 AI 사용량이 다 찼어요. 내일 다시 이용해 주세요.",
    "unavailable": "지금은 AI 사용량을 확인할 수 없어 AI 를 잠시 쉬어요. 잠시 뒤 다시 해 주세요.",
}

last_problem = ""  # 마지막으로 DB 확인에 실패한 까닭 (blocked() 가 detail 로 알려 줌)


def client_ip(headers, fallback: str) -> str:
    """요청한 사람의 IP. Vercel 은 진짜 IP 를 x-forwarded-for 맨 앞에 넣어 줍니다."""
    forwarded = (headers.get("x-forwarded-for") or "").split(",")[0].strip()
    return forwarded or (headers.get("x-real-ip") or "").strip() or fallback


def who_of(ip: str, secret: str) -> str:
    """IP 를 그대로 저장하지 않고, 비밀 키를 섞어 알아볼 수 없는 글자로 바꿉니다. (개인정보 보호)"""
    return hmac.new(secret.encode("utf-8"), ip.encode("utf-8"), hashlib.sha256).hexdigest()[:24]


def base_url(url: str) -> str:
    """https://xxxx.supabase.co 만 남깁니다. 대시보드의 "API URL"(…/rest/v1/)을 넣어도 되게. (2026-12-03 배포에서 404)"""
    url = url.strip().rstrip("/")
    return url[: -len("/rest/v1")] if url.endswith("/rest/v1") else url


def check(ip: str, supabase_url: str, service_key: str, timeout: float = 5) -> str:
    """'ok' 면 AI 를 불러도 됩니다. 아니면 막은 까닭('minute'·'day'·'total'·'unavailable').

    DB 가 없거나 답하지 않으면 'unavailable' 로 막습니다. (확인 못 한 채 AI 를 열어 두면 공격을 못 막으니까)
    """
    global last_problem
    if not supabase_url or not service_key:
        last_problem = "no_settings"
        return "unavailable"
    body = {"who": who_of(ip, service_key), "per_minute": PER_MINUTE, "per_day": PER_DAY, "total_day": TOTAL_PER_DAY}
    headers = {"Content-Type": "application/json", "apikey": service_key}
    # 옛 방식 키(eyJ… 로 시작하는 JWT)만 Authorization 에도 넣습니다.
    # 새 방식 비밀 키(sb_secret_…)를 여기 넣으면 Supabase 가 거절해서, 배포에서 "확인할 수 없음" 이 떴어요. (2026-12-03)
    if service_key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {service_key}"
    request = urllib.request.Request(
        f"{base_url(supabase_url)}/rest/v1/rpc/ai_take", data=json.dumps(body).encode("utf-8"), headers=headers, method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:  # 401·403: 키 문제, 404: 005 SQL 을 아직 안 돌림
        last_problem = f"db_http_{e.code}"
        print(f"[사용량] 확인 실패: {last_problem}", flush=True)  # 응답 본문엔 키가 섞일 수 있어 번호만 남깁니다.
        return "unavailable"
    except Exception as e:  # 꺼짐·시간 초과 등
        last_problem = f"db_{type(e).__name__}"
        print(f"[사용량] 확인 실패: {last_problem}", flush=True)
        return "unavailable"
    if result in ("ok", "minute", "day", "total"):
        return result
    last_problem = "db_bad_answer"
    return "unavailable"


def blocked(reason: str) -> tuple[int, dict]:
    """막았을 때 돌려줄 (상태 코드, 내용). 429 = "너무 많이 불렀어요" 라는 약속된 번호."""
    if reason == "unavailable":
        # detail: 왜 확인을 못 했는지 짧은 번호만 (비밀 값 없음). 배포에서 원인을 바로 알 수 있게
        return 503, {"error": "limit", "reason": reason, "message": MESSAGES[reason], "detail": last_problem}
    return 429, {"error": "limit", "reason": reason, "message": MESSAGES[reason]}
