@echo off
rem 더블클릭(또는 터미널에서 start.cmd)하면 로컬에서 전부 켭니다.
rem   DB(Docker, 54321) → 서버 api(8000) → 자전거 페이지 bike(5500) → 웹 web(3000)
rem 창 제목을 jeju-… 로 붙여 두는 까닭: stop.cmd 가 그 이름으로 찾아 한꺼번에 끄려고요.
chcp 65001 >nul
cd /d "%~dp0"

rem ── 처음 한 번만: 설치가 안 돼 있으면 설치 ──
if not exist api\.venv (
  echo [설치] 서버 패키지
  python -m venv api\.venv
  api\.venv\Scripts\python.exe -m pip install -q -r api\requirements-dev.txt
)
if not exist web\node_modules (
  echo [설치] 웹 패키지
  call npm install --prefix web --no-audit --no-fund
)
if not exist api\.env echo [주의] api\.env 가 없습니다. api\.env.example 을 복사해 값을 채우세요.

rem ── DB: Docker Desktop 이 꺼져 있으면 켜고, 준비될 때까지 기다림 ──
rem (괄호 블록 안에서는 goto 가 잘 안 되어서, 줄마다 나눠 씁니다)
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
echo [DB] Docker Desktop 켜는 중... 1~2분 걸릴 수 있어요
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
:wait_docker
timeout /t 3 /nobreak >nul
docker info >nul 2>&1
if errorlevel 1 goto wait_docker
:docker_ready
docker compose -f dev\docker-compose.yml up -d

rem ── 서버 · 자전거 페이지 · 웹을 각각 창 하나씩 ──
start "jeju-api" cmd /k "cd /d %~dp0api && .venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"
start "jeju-bike" cmd /k "cd /d %~dp0 && python bike\server.py"
start "jeju-web" cmd /k "cd /d %~dp0web && npm run dev"

echo.
echo 켜는 중입니다. 10초쯤 뒤에 열어 보세요.
echo   자전거 페이지  http://localhost:5500
echo   웹            http://localhost:3000
echo   서버 문서      http://localhost:8000/docs
echo 끄려면 stop.cmd
