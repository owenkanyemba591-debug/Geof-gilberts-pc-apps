@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Python environment not found. Run uv sync from the project folder first.
    pause
    exit /b 1
)

if not exist "frontend\node_modules\next\dist\bin\next" (
    echo Frontend dependencies not found. Run npm install in the frontend folder first.
    pause
    exit /b 1
)

if not defined DATABASE_URL set "DATABASE_URL=sqlite:///./geofgilberts.db"
set "PYTHONPATH=%CD%\src"
set "API_SERVER_URL=http://127.0.0.1:8000"

if not exist "frontend\.next\BUILD_ID" (
    echo Creating the optimized website build...
    pushd frontend
    call npm run build
    if errorlevel 1 (
        popd
        echo Website build failed. See the output above and fix the reported issue.
        pause
        exit /b 1
    )
    popd
)

powershell -NoProfile -Command "try { $app = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/' -TimeoutSec 2; if ($app.name -eq 'Geof Gilberts PC Apps') { exit 0 } else { exit 1 } } catch { exit 1 }"
if errorlevel 1 start "Geof Gilberts API" cmd /k ".venv\Scripts\python.exe -m uvicorn agrimind.main:app --host 127.0.0.1 --port 8000"

powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(60); do { try { $app = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/' -TimeoutSec 2; if ($app.name -eq 'Geof Gilberts PC Apps') { exit 0 } } catch { }; Start-Sleep -Seconds 1 } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
    echo The Geof Gilberts API did not start. Check its command window and database settings.
    pause
    exit /b 1
)

powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -TimeoutSec 2 -UseBasicParsing | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 start "Geof Gilberts Website" /D "%CD%\frontend" cmd /k "npm run start -- --hostname 127.0.0.1 --port 3000"

powershell -NoProfile -Command "$deadline = (Get-Date).AddSeconds(60); do { try { Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -TimeoutSec 2 -UseBasicParsing | Out-Null; exit 0 } catch { Start-Sleep -Seconds 1 } } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
    echo The Geof Gilberts website did not start. Check its command window for errors.
    pause
    exit /b 1
)

start "" "http://localhost:3000"
endlocal