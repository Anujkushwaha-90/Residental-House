@echo off
echo =======================================================
echo    Starting ResiVault 3D Local Server
echo    Please wait...
echo =======================================================
echo.
echo Opening browser...
start http://localhost:8000
echo.
echo Running server (Press Ctrl+C to stop)...
python -m http.server 8000
