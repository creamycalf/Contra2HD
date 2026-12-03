@echo off
cd /d "%~dp0"
node scripts\serve-build.mjs --open
if errorlevel 1 pause
