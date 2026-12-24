@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 채그로 방문 후기 수집 중...
node tools\collect.mjs
echo.
pause
