@echo off
setlocal
cd /d "%~dp0"

set "VENV_PY=C:\Users\enigm\Desktop\capstone_project\venv\Scripts\python.exe"

if not exist "%VENV_PY%" (
  echo ERROR: venv Python not found:
  echo   %VENV_PY%
  pause
  exit /b 1
)

echo Stopping any old Capstone/Streamlit servers...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'python.exe' -or $_.Name -eq 'python3.13.exe') -and $_.CommandLine -like '*streamlit*' -and $_.CommandLine -like '*Home.py*' }; foreach ($x in $p) { Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue; try { Wait-Process -Id $x.ProcessId -Timeout 5 -ErrorAction SilentlyContinue } catch {} }"

echo Waiting for port 8501 to be free...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline = (Get-Date).AddSeconds(15); while ((Get-Date) -lt $deadline) { try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 8501); $c.Close(); Start-Sleep -Milliseconds 400 } catch { break } }"

echo Starting the site with the project venv Python...
echo Keep this window open while you use the site.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 6; Start-Process 'http://localhost:8501'"
"%VENV_PY%" -m streamlit run Home.py --server.port 8501 --browser.gatherUsageStats false

pause
