@echo off
title ColorLab
if not exist "%~dp0app\node.exe" goto missing
"%~dp0app\node.exe" "%~dp0app\server.cjs"
if errorlevel 1 pause
exit /b

:missing
echo.
echo   ColorLab files are missing.
echo.
echo   If you opened this from inside the ZIP file, close this window,
echo   right-click the ZIP file, choose "Extract All", and then open
echo   "Start ColorLab" from the new folder.
echo.
pause
exit /b 1
