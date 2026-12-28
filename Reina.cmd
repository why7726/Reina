@echo off
cd /d "%~dp0web"
set ELECTRON_RUN_AS_NODE=
start "" "..\app\node_modules\electron\dist\electron.exe" fenetre.js
