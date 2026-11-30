@echo off
chcp 65001 >nul
title 🐮 2026 高中同學聖誕火鍋派對伺服器 - 牛牛旅行社
echo ===================================================
echo   🎅 2026 高中同學聖誕火鍋派對 🍲
echo   主辦單位：牛牛旅行社 🐮✈️
echo   正在啟動本機伺服器...
echo ===================================================
echo.
echo 【提示】
echo  1. 網頁伺服器即將在 http://localhost:3000 運行
echo  2. 同名再次報名會「自動覆蓋更新」資料！
echo  3. 想要關閉伺服器時，直接關閉本視窗即可。
echo.
start http://localhost:3000
node --watch server.js
pause
