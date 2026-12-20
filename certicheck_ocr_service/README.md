# CertiCheck OCR + Gemini Extraction Service

Standalone Python microservice for CertiCheck. It supports selectable-text PDFs, scanned PDFs, and common image formats.

## What it does

- Extracts selectable text from PDFs with PyMuPDF.
- Detects pages with little/no selectable text and runs Tesseract OCR on those pages.
- Runs Tesseract OCR on PNG, JPG/JPEG, TIFF, BMP, and WEBP images.
- Optionally sends extracted text to Gemini to structure certificate fields.
- Returns the raw extracted text, page-level extraction method, and structured fields.
- Does **not** decide whether a certificate is genuine.

## Requirements

- Python 3.10 or newer.
- Tesseract OCR installed on Windows.
- A Gemini API key for AI structuring (text-only OCR works without it).

Install Tesseract OCR for Windows from the official UB Mannheim distribution:
https://github.com/UB-Mannheim/tesseract/wiki

During installation, include English language data. Typical executable path:
`C:\Program Files\Tesseract-OCR\tesseract.exe`

## Setup in PowerShell

Open PowerShell in the folder containing `requirements.txt`:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Set the Tesseract path (adjust if installed elsewhere):

```powershell
$env:TESSERACT_CMD = "C:\Program Files\Tesseract-OCR\tesseract.exe"
```

Set your Gemini key for structured extraction:

```powershell
$env:GEMINI_API_KEY = "YOUR_GEMINI_API_KEY"
$env:GEMINI_MODEL = "gemini-2.5-flash"
```

Do not commit your API key or share it in screenshots. These variables must be set in the same PowerShell window used to launch Uvicorn.

## Run

From this folder:

```powershell
.\.venv\Scripts\python.exe -m uvicorn ocr_service.main:app --host 127.0.0.1 --port 8000 --reload
```

Open:
- Health: http://127.0.0.1:8000/health
- Interactive API docs: http://127.0.0.1:8000/docs

## API endpoints

### `GET /health`

Reports whether Tesseract is discoverable and whether Gemini is configured.

### `POST /api/ocr/extract`

Multipart form upload; field name must be `file`.

Returns extracted text, page-by-page extraction method and OCR confidence where available.

### `POST /api/ocr/extract-and-structure`

Multipart form upload; field name must be `file`.

Runs OCR/text extraction, then Gemini field extraction. Gemini key is required.

### `POST /api/ocr/structure`

JSON body:

```json
{"text":"Paste OCR text here"}
```

Runs Gemini structuring on existing text.

## Example response fields

`structured_data` contains:
- `student_name`
- `course_name`
- `issuing_organization`
- `certificate_id`
- `completion_date`
- `issue_date`
- `grade_or_score`
- `other_details`
- `uncertain_fields`

Missing/unclear values are returned as `null`; the model is instructed not to invent values.

## Notes and limitations

- OCR quality depends on scan resolution, skew, contrast, and language data.
- English is the default OCR language. Set `TESSERACT_LANG` to installed language codes if needed.
- The service currently extracts English text by default; Kannada or other language support requires installing the corresponding Tesseract language data.
- Gemini requires internet access and a valid API key.
- The service is not yet wired into the existing React/Spring Boot project. The frontend/backend must call these endpoints, and the existing upload flow must be updated to use the returned data.
- No issuer portal scraping, QR verification, digital-signature verification, trusted-reference comparison, or image-forgery verdict is performed here.
