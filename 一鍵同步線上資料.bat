@echo off
chcp 65001 >nul
title 🐮 牛牛火鍋派對 - 一鍵同步與備份線上資料
echo.
echo ========================================================
echo   2026 聖誕火鍋派對 - 線上資料自動同步與歷史備份
echo ========================================================
echo.
echo 正在連線 https://two026xmasparty.onrender.com 擷取最新名單...
echo.

node scripts/sync-backup.js

echo.
echo ========================================================
echo 按任意鍵關閉此視窗...
pause >nul
