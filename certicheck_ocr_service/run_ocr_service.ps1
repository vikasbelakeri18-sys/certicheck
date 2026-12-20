# Run from the OCR service folder.
if (-not (Test-Path ".\.venv\Scripts\python.exe")) {
    py -3 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install --upgrade pip
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
}
.\.venv\Scripts\python.exe -m uvicorn ocr_service.main:app --host 127.0.0.1 --port 8000 --reload
