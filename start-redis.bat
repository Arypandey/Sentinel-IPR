@echo off
echo Starting Redis Server...
cd %~dp0
redis-server
pause
