@echo off
rem Dvojklik: build, commit a nahrani zmen na GitHub (web se aktualizuje sam).
cd /d "%~dp0"
chcp 65001 >nul

node scripts\build.mjs
if errorlevel 1 goto buildfail

echo.
set CHANGES=0
for /f %%i in ('git status --porcelain ^| find /c /v ""') do set CHANGES=%%i
if "%CHANGES%"=="0" goto nochange

git status --short
echo.
set "MSG="
set /p "MSG=Popis zmeny, Enter = Aktualizace: "
if not defined MSG set "MSG=Aktualizace"

git add -A
git commit -m "%MSG%"
git push
if errorlevel 1 goto pushfail

echo.
echo Hotovo. Web se aktualizuje za 1-2 minuty: https://xvokac.github.io/harec-trener/
goto end

:buildfail
echo.
echo Build skoncil chybou - nic se neodesila. Opravte chyby a zkuste znovu.
goto end

:nochange
echo Zadne zmeny k odeslani.
goto end

:pushfail
echo.
echo Odeslani se nepovedlo - zkontrolujte pripojeni a prihlaseni: gh auth status
goto end

:end
echo.
pause
