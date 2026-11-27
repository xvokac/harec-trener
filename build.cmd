@echo off
rem Dvojklik: aktualizuje pomucky, synchronizuje tridu N a zkontroluje data.
cd /d "%~dp0"
node scripts\build.mjs
echo.
pause
