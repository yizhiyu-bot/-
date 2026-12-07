@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo        拼音精灵岛 - 本地启动中...
echo ==========================================
echo.
if not exist "node_modules" (
  echo 首次启动，正在安装依赖，请稍候...
  call npm.cmd install
)
echo 启动完成后，电脑浏览器会自动打开，同一 Wi-Fi 下的 iPad 也可输入下方 Network 地址访问。
echo (提示：iPad 如需录音，请部署到免费 HTTPS 静态网站后打开)
echo.
start "" "http://localhost:5173"
call npm.cmd run dev
pause
