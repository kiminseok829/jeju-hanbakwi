"""AI 사용량 제한 — AI(Gemini)를 부르기 직전에 "이 사람 더 써도 되나?" 를 DB 에 묻습니다.

왜? 누군가 AI 주소를 수천 번 부르면 AI 할당량·요금이 바닥나 모두가 못 쓰게 됩니다.
자전거 페이지 서버(bike/api/_limit.py)와 같은 한도, 같은 DB 함수(ai_take)를 씁니다.
그래서 "사이트 전체 하루 3000번" 은 두 서버를 합친 횟수입니다.

한도에 걸리면 AI 대신 자동 답변을 주고, 까닭(notice)을 함께 돌려줍니다. (화면이 죽지 않게)
"""

import hashlib
import hmac

from config import settings

# (2026-12-07 사용자: 같은 IP 하루 30번에 걸려 "자동 답변" 이 자주 떠서 올림. 실제 상한은 Gemini 무료 할당량)
PER_MINUTE = 10       # 한 사람(IP)당 1분에
PER_DAY = 300         # 한 사람(IP)당 하루에
TOTAL_PER_DAY = 3000  # 사이트 전체 하루에

# 관리자 AI(/bike/admin/ai/plan)는 IP 가 아니라 "관리자" 칸 하나로 따로 셉니다.
# 같은 IP 로 사이트를 둘러보며 AI 를 쓰면 하루 한도에 걸려 관리까지 막혀서. (전체 3000번에는 함께 들어감)
ADMIN_WHO = "admin"    # IP 를 바꾼 글자(16진수 24자)와 겹치지 않음
ADMIN_PER_MINUTE = 10
ADMIN_PER_DAY = 100

MESSAGES = {
    "minute": "AI 에게 너무 빨리 물어봤어요. 1분쯤 뒤에 다시 해 주세요.",
    "day": "오늘 AI 를 쓸 수 있는 횟수를 다 썼어요. 내일 다시 이용해 주세요.",
    "total": "오늘 사이트 전체 AI 사용량이 다 찼어요. 내일 다시 이용해 주세요.",
    "unavailable": "지금은 AI 사용량을 확인할 수 없어 AI 를 잠시 쉬어요. 잠시 뒤 다시 해 주세요.",
    "admin_minute": "관리자 AI 를 너무 빨리 불렀어요. 1분쯤 뒤에 다시 해 주세요.",
    "admin_day": f"오늘 관리자 AI 횟수({ADMIN_PER_DAY}번)를 다 썼어요. 내일 다시 이용해 주세요.",
}


def client_ip(headers, fallback: str) -> str:
    """요청한 사람의 IP. Vercel 은 진짜 IP 를 x-forwarded-for 맨 앞에 넣어 줍니다."""
    forwarded = (headers.get("x-forwarded-for") or "").split(",")[0].strip()
    return forwarded or (headers.get("x-real-ip") or "").strip() or fallback


def who_of(ip: str) -> str:
    """IP 를 그대로 저장하지 않고, 비밀 키를 섞어 알아볼 수 없는 글자로 바꿉니다. (개인정보 보호)"""
    secret = settings.supabase_service_role_key or "no-key"
    return hmac.new(secret.encode("utf-8"), ip.encode("utf-8"), hashlib.sha256).hexdigest()[:24]


def check_admin(repo) -> str:
    """관리자 AI 용. check 와 같지만 관리자 칸·관리자 한도로 셉니다. 막히면 'admin_minute'·'admin_day'·'total'·'unavailable'."""
    try:
        result = repo.take_ai_quota(ADMIN_WHO, ADMIN_PER_MINUTE, ADMIN_PER_DAY, TOTAL_PER_DAY)
    except Exception as e:
        print(f"[사용량] 확인 실패: {type(e).__name__}", flush=True)
        return "unavailable"
    if result in ("minute", "day"):
        return f"admin_{result}"
    return result if result in ("ok", "total") else "unavailable"


def check(repo, ip: str) -> str:
    """'ok' 면 AI 를 불러도 됩니다. 아니면 막은 까닭('minute'·'day'·'total'·'unavailable').

    DB 가 답하지 않으면 'unavailable' 로 막습니다. (확인 못 한 채 AI 를 열어 두면 공격을 못 막으니까)
    """
    try:
        result = repo.take_ai_quota(who_of(ip), PER_MINUTE, PER_DAY, TOTAL_PER_DAY)
    except Exception as e:  # DB 꺼짐·표 없음 등
        print(f"[사용량] 확인 실패: {type(e).__name__}", flush=True)  # 키가 섞일 수 있어 종류만 남깁니다.
        return "unavailable"
    return result if result in ("ok", "minute", "day", "total") else "unavailable"
