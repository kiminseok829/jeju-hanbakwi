@echo off
rem 더블클릭하면 앱을 에뮬레이터에 띄우고, 코드를 저장할 때마다 자동으로 다시 그립니다. (자세한 것은 tool\dev.ps1)
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tool\dev.ps1"
pause
