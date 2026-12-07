"""환경변수(.env)를 한 곳에서 읽습니다.

비밀 값은 코드에 적지 않고 api/.env 파일에 둡니다. (.env 는 git 에 올라가지 않습니다)
처음에는 .env.example 을 .env 로 복사해서 값을 채우세요.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# 어디서 실행하든 api/.env 를 읽도록 이 파일 위치를 기준으로 찾습니다.
load_dotenv(Path(__file__).parent / ".env")


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


class Settings:
    # Supabase (DB)
    supabase_url = _env("SUPABASE_URL").rstrip("/")
    supabase_service_role_key = _env("SUPABASE_SERVICE_ROLE_KEY")

    # AI (Gemini). 비어 있으면 /bike/ask · /bike/plan 은 규칙으로 계산한 "자동 답변" 을 돌려줍니다.
    gemini_api_key = _env("GEMINI_API_KEY")
    # 자전거 AI 가 먼저 써 볼 모델. 비우면 services/gemini.py 의 기본 목록 순서대로 씁니다.
    bike_gemini_model = _env("BIKE_GEMINI_MODEL")

    # 한국관광공사 TourAPI. 비어 있으면 /bike/stays 는 인증센터 근처 숙소 목록 없이 돌려줍니다.
    tour_api_key = _env("TOUR_API_KEY")

    # 관리자 계정 하나 (bike/admin.html). 둘 중 하나라도 비면 관리자 로그인이 꺼집니다(503).
    admin_username = _env("ADMIN_USERNAME")
    admin_password = _env("ADMIN_PASSWORD")

    # 이 서버를 불러도 되는 화면 주소들(쉼표로 구분). 배포한 웹·앱 주소를 여기에 추가합니다.
    allowed_origins = [o.strip() for o in _env("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]


settings = Settings()
