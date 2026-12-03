"""주소(라우터)들이 함께 쓰는 "주입할 것"들. (의존성 주입)

FastAPI 의 Depends(...) 에 넣는 함수입니다. 주소는 "무엇이 필요한지"만 적고,
실제로 무엇을 줄지는 여기서 정합니다. 그래서 테스트에서는 가짜로 바꿔 끼울 수 있습니다.

  DB          → repo.get_repo
  AI 사용량   → get_ai_limit (AI 를 부르기 직전에 "써도 되나?" 를 묻는 함수를 줌)

앞으로 주소들이 함께 쓸 것이 생기면 여기에 함수를 더합니다.
"""

from fastapi import Depends, Request

from repo import get_repo
from services import ai_limit


def get_ai_limit(request: Request, repo=Depends(get_repo)):
    """요청한 사람의 IP 로 사용량을 확인하는 함수를 돌려줍니다.
    바로 세지 않고 함수로 주는 까닭: 잘못된 요청·AI 키 없음처럼 AI 를 안 부르는 경우엔 세지 않으려고요."""
    ip = ai_limit.client_ip(request.headers, request.client.host if request.client else "")
    return lambda: ai_limit.check(repo, ip)
