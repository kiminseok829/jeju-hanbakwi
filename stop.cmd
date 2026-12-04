@echo off
rem start.cmd 로 켠 것을 모두 끕니다. (DB 자료는 Docker 볼륨에 남아 다음에 그대로 씁니다)
chcp 65001 >nul
cd /d "%~dp0"

rem start.cmd 가 연 창(jeju-…)과 그 안의 프로그램까지 한꺼번에
taskkill /FI "WINDOWTITLE eq jeju-*" /T /F >nul 2>&1

rem 창을 닫아 버렸거나 다른 곳에서 켠 경우를 위해: 8000·5500·3000 번을 쥔 프로그램도 끔
rem 서버(--reload)는 일하는 자식 프로세스가 포트를 이어받아 남기 때문에, 자식까지(/T) 그리고 부모가 먼저 죽어 남은 자식(parent_pid=…)도 끕니다
powershell -NoProfile -Command "$ids = (Get-NetTCPConnection -State Listen -LocalPort 8000,5500,3000 -ErrorAction SilentlyContinue).OwningProcess | Sort-Object -Unique; foreach ($id in $ids) { taskkill /PID $id /T /F 2>$null | Out-Null; Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | Where-Object { $_.CommandLine -like \"*parent_pid=$id*\" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force } }"

docker info >nul 2>&1
if not errorlevel 1 docker compose -f dev\docker-compose.yml stop

echo 모두 껐습니다.
