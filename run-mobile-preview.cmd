@echo off
cd /d "%~dp0"
set HOST=0.0.0.0
set PORT=5174
"D:\Program Files\nodejs\node.exe" "%~dp0scripts\preview-server.mjs"
