@echo off
title VAL Overlay Studio
cd /d "%~dp0"
echo Starting VAL Overlay Studio (Server + Client)...
start "" http://localhost:5173
npm run dev
