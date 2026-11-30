@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo AgriMind Python environment was not found. Run uv sync from the project folder first.
    pause
    exit /b 1
)

if not exist "frontend\node_modules\next\dist\bin\next" (
    echo Frontend dependencies were not found. Run npm install in the frontend folder first.
    pause
    exit /b 1
)

if not exist "frontend\.next\BUILD_ID" (
    echo Creating the optimized frontend build...
    pushd frontend
    call npm run build
    if errorlevel 1 (
        popd
        echo Frontend build failed. See the output above and fix the reported issue.
        pause
        exit /b 1
    )
    popd
)

set "PYTHONPATH=%CD%\src"
powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 2 -UseBasicParsing | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 start "AgriMind API" cmd /k ".venv\Scripts\python.exe -m uvicorn agrimind.main:app --host 127.0.0.1 --port 8000"

powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -TimeoutSec 2 -UseBasicParsing | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 start "AgriMind Web" /D "%CD%\frontend" cmd /k "npm run start"

powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(60); do { try { Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -TimeoutSec 2 -UseBasicParsing | Out-Null; exit 0 } catch { Start-Sleep -Seconds 1 } } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
    echo AgriMind did not start in time. Check the API and frontend command windows for errors.
    pause
    exit /b 1
)

start "" "http://localhost:3000"

endlocal