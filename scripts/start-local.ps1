$pythonExe = "python"
if (Test-Path "C:\Users\Ngoc Minh Kien\AppData\Local\Programs\Python\Python312\python.exe") {
    $pythonExe = "C:\Users\Ngoc Minh Kien\AppData\Local\Programs\Python\Python312\python.exe"
}

Start-Process -FilePath $pythonExe -ArgumentList "-m", "uvicorn", "src.app.api.main:app", "--host", "127.0.0.1", "--port", "8000" -NoNewWindow
Start-Process -FilePath "npm" -ArgumentList "run", "start", "--", "-p", "3000" -NoNewWindow
Write-Host "FastAPI running on http://127.0.0.1:8000 and Next.js running on http://localhost:3000"
