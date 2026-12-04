@echo off
chcp 936 >nul
title 我的工作与生活 - 本地服务
cd /d "%~dp0"
color 0F

set "NODE_DIR="
set "FALLBACK=C:\Users\ll_36\AppData\Local\Doubao\User Data\sandbox_runtime\bases\c98c5042338ed152c6f10ecd8591889f\node"

rem ── 1. 系统 PATH 里有 node 就直接用
where node >nul 2>nul
if %errorlevel%==0 goto haveNode

rem ── 2. 用已知的豆包运行时目录
if exist "%FALLBACK%\node.exe" set "NODE_DIR=%FALLBACK%"

rem ── 3. 目录名变了就在 bases 下翻一个
if not defined NODE_DIR (
  for /d %%d in ("%LOCALAPPDATA%\Doubao\User Data\sandbox_runtime\bases\*") do (
    if exist "%%d\node\node.exe" set "NODE_DIR=%%d\node"
  )
)

if not defined NODE_DIR goto noNode
set "PATH=%NODE_DIR%;%PATH%"

:haveNode
rem ── 服务已经在跑：直接开浏览器，不再启动第二个
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:25101/' -UseBasicParsing -TimeoutSec 3; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo 服务已经在运行，这就给你打开浏览器……
  start "" "http://localhost:25101"
  ping -n 4 127.0.0.1 >nul
  exit /b 0
)

echo.
echo   正在启动「我的工作与生活」……
echo   几秒后会自动打开浏览器，地址是 http://localhost:25101
echo.
echo   这个黑窗口别关，关掉等于退出应用（数据存在浏览器里，不会丢）。
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 8; Start-Process 'http://localhost:25101'"
call npm run dev -- --port 25101
echo.
echo 服务已经停止。按任意键关闭窗口。
pause >nul
exit /b 0

:noNode
echo.
echo   找不到 Node 运行时，启动不了。
echo   这台电脑上没装 Node.js，也不在豆包的运行时目录里。
echo   装一个 Node.js（LTS 版）再双击本文件就行。
echo.
pause
exit /b 1