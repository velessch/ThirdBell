@echo off
chcp 65001 >nul
cd /d "%~dp0"
".\runtime\node.exe" ".\server.mjs" "%~1"
if errorlevel 1 pause
