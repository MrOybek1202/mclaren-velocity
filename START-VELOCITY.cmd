@echo off
cd /d "%~dp0"
set PORT=8086
echo VELOCITY - http://127.0.0.1:8086/monolith.html
echo Keep this window open while viewing the website.
node server.mjs
pause
