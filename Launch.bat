@echo off
cd /d "%~dp0"
set "PY=python"
where py >nul 2>nul && set "PY=py -3"
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8765"
%PY% server.py
if errorlevel 1 pause
