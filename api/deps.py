"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB          → repo.get_repo
  AI 사용량   → get_ai_limit (AI 를 부르기 직전에 "써도 되나?" 를 묻는 함수를 줌)
  관리자      → require_admin (토큰이 없거나 틀리면 주소에 닿기 전에 막음)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

from fastapi import Depends, Header, HTTPException, Request

from repo import get_repo
from services import admin_auth, ai_limit


def get_ai_limit(request: Request, repo=Depends(get_repo)):
    """요청한 사람의 IP 로 사용량을 확인하는 함수를 돌려줍니다.
    바로 세지 않고 함수로 주는 까닭: 잘못된 요청·AI 키 없음처럼 AI 를 안 부르는 경우엔 세지 않으려고요."""
    ip = ai_limit.client_ip(request.headers, request.client.host if request.client else "")
    return lambda: ai_limit.check(repo, ip)


def get_admin_ai_limit(repo=Depends(get_repo)):
    """관리자 AI 용 사용량 확인 함수. IP 가 아니라 관리자 칸으로 셉니다 (services/ai_limit.check_admin)."""
    return lambda: ai_limit.check_admin(repo)


def require_admin(authorization: str | None = Header(default=None)):
    """관리자 주소 앞의 문지기. 화면에서 메뉴를 숨기는 것만으로는 누구나 주소를 직접 부를 수 있어서 서버가 막습니다.
    머리글이 없으면 401(로그인부터), 있는데 틀리거나 기한이 지났으면 403(관리자가 아님)."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="관리자 로그인이 필요합니다.")
    if not admin_auth.verify_token(authorization.removeprefix("Bearer ").strip()):
        raise HTTPException(status_code=403, detail="관리자만 쓸 수 있습니다. 다시 로그인해 주세요.")
