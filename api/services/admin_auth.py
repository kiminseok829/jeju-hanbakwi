"""관리자 로그인과 토큰. 새 라이브러리 없이 파이썬 기본 hmac 만 씁니다.

왜 이렇게 하나:
  - 관리자는 한 명이라 DB 에 계정 표를 만들지 않고, 아이디·비밀번호는 api/.env 에만 둡니다.
  - 로그인에 성공하면 "언제까지 쓸 수 있음" 에 서명을 붙인 토큰을 줍니다. 서버는 서명만 다시 계산해 맞는지 봅니다.
  - 서명 열쇠를 아이디·비밀번호에서 만들기 때문에, 비밀번호를 바꾸면 그전 토큰은 모두 쓸 수 없게 됩니다.
"""

import hashlib
import hmac
import time

from config import settings

TOKEN_SECONDS = 12 * 3600  # 12시간이 지나면 다시 로그인


def enabled() -> bool:
    return bool(settings.admin_username and settings.admin_password)


def _key() -> bytes:
    return hashlib.sha256(f"bike-admin:{settings.admin_username}:{settings.admin_password}".encode()).digest()


def _sign(expires: int) -> str:
    return hmac.new(_key(), str(expires).encode(), hashlib.sha256).hexdigest()


def check_login(username: str, password: str) -> bool:
    """compare_digest: 글자를 끝까지 비교해서, 걸린 시간으로 몇 글자가 맞았는지 알아낼 수 없게 합니다."""
    same_user = hmac.compare_digest(username.encode(), settings.admin_username.encode())
    same_pw = hmac.compare_digest(password.encode(), settings.admin_password.encode())
    return enabled() and same_user and same_pw


def make_token(now: float | None = None) -> str:
    expires = int((time.time() if now is None else now) + TOKEN_SECONDS)
    return f"{expires}.{_sign(expires)}"


def verify_token(token: str, now: float | None = None) -> bool:
    if not enabled():
        return False
    expires, _, signature = token.partition(".")
    if not expires.isdigit() or not hmac.compare_digest(signature, _sign(int(expires))):
        return False
    return (time.time() if now is None else now) < int(expires)
