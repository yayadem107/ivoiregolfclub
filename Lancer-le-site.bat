@echo off
REM Lance le site Ivoire Golf Club en local pour la presentation.
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080/"
  python -m http.server 8080
) else (
  start "" "%~dp0index.html"
)
