# CertiCheck — NPTEL Certificate Screening

CertiCheck is a React + Spring Boot application for screening NPTEL certificates in batches of up to 10 files. It retains the existing Firebase authentication, MySQL persistence, Python FastAPI OCR/Gemini service and Excel export.

## Project structure

- `frontend/` — React/Vite interface, Firebase authentication, upload workflow, progress animation, results and detailed certificate report.
- `backend/` — Spring Boot API, Firebase ID-token verification, MySQL persistence, document processing orchestration, risk assessment and XLSX export.
- `certicheck_ocr_service/` — Python FastAPI service for PDF/image text extraction, Tesseract OCR and Gemini structured extraction.
- `database-create.sql` — database creation script.

## Screening workflow

1. Sign in using the existing Firebase login.
2. Upload 1–10 NPTEL certificate files (PDF, PNG, JPG or JPEG; maximum 10 MB per file).
3. Click **Verify Certificates** once.
4. Watch the animated drill-bit indicator while the backend performs the three phases:
   - **Phase 1 — Text Extraction:** PDF text extraction / Tesseract OCR followed by Gemini structured extraction.
   - **Phase 2 — Document Analysis:** PDF metadata and selectable-text typography checks. A difference in the recipient-name typography is only a low-confidence review indicator.
   - **Phase 3 — Risk Assessment:** combines supported forensic findings and checks whether selected Gemini fields can be corroborated in the OCR text, then stores an explainable 0–100 risk score.
5. Open **View** for the detailed certificate report, including the original file, extracted values, findings, coverage and limitations.
6. Download the batch workbook as `.xlsx`.

## Important analysis limitations

This build is a screening aid, not an issuer authenticity decision.

- No approved/versioned NPTEL template dataset is bundled, so the application does not claim to validate exact NPTEL font families, coordinates or design rules.
- The PDF typography check can compare the extracted student-name text with the document's dominant font family and median font size. This can produce false positives because legitimate certificates may style names differently.
- Automated photo-editing, ELA/copy-move detection and robust image tampering detection are **not implemented** in this build. Those checks are explicitly shown as **Not assessed**; the system does not claim to detect photo manipulation.
- PDF incremental-revision detection and digital-signature verification are not implemented.
- OCR/Gemini mismatch indicators are low-confidence checks and may result from OCR recognition differences.
- A low risk score is not proof that a certificate is genuine. A high score is not proof that it is fake. Human review and issuer confirmation remain necessary.
- No automated NPTEL portal scraping or private account access is performed.

The risk score is a configurable-style rule-based screening score in the current implementation, not a probability of fraud.

## Requirements

- Node.js 24.12 or newer (the retained Firebase SDK package declares this engine requirement)
- Java 21
- MySQL 8
- Python 3.10+
- Tesseract OCR installed and available on PATH, or configured through `TESSERACT_CMD`
- Firebase project with Email/Password and Google sign-in enabled
- Firebase Web App configuration
- Firebase Admin service-account JSON
- Gemini API key for Gemini extraction

## Setup

### 1. Database

Run `database-create.sql` in MySQL. The backend uses Hibernate `ddl-auto=update` for its application tables.

### 2. Frontend

Copy `frontend/.env.example` to `frontend/.env.local` and fill in the Firebase Web App configuration values.

Add `http://localhost:5173` to Firebase Authentication → Settings → Authorized domains.

From `frontend/`:

```powershell
npm ci
npm run dev
```

### 3. Backend

Copy `backend/.env.example` to `backend/.env` and configure:

- `DB_USERNAME`
- `DB_PASSWORD`
- `FIREBASE_SERVICE_ACCOUNT`
- `GEMINI_API_KEY` only if used by the Java fallback
- `TESSERACT_CMD` if Tesseract is not on PATH

Never commit `.env`, service-account JSON, database passwords, API keys or tokens. A previous version of the public repository contained commented credential-like values in an example file; if any of those values were real or reused, rotate them immediately and consider removing them from Git history.

From `backend/`:

```powershell
.\mvnw.cmd clean package -DskipTests
java -jar target\certicheck-backend-1.0.0.jar
```

### 4. Python OCR and Gemini service

Copy `certicheck_ocr_service/.env.example` to `.env` in that folder and set:

- `GEMINI_API_KEY`
- `GEMINI_MODEL` (default: `gemini-2.5-flash`)
- `TESSERACT_CMD` if needed

Create and activate a virtual environment, install dependencies, then run:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn ocr_service.main:app --host 127.0.0.1 --port 8000
```

## API workflow

- `POST /api/screening/batches` — upload and start a batch.
- `GET /api/screening/batches/{batchId}/progress` — read current phase and per-file status.
- `GET /api/screening/batches/{batchId}/results` — retrieve final results.
- `GET /api/screening/certificates/{id}` — retrieve one certificate's persisted report data.
- `GET /api/screening/certificates/{id}/file` — retrieve the original uploaded file.
- `GET /api/screening/batches/{batchId}/export` — download the XLSX workbook.

All screening endpoints require a Firebase ID token. Batch and certificate reads are scoped to the authenticated user.

## Export workbook

The `.xlsx` workbook contains:
- Batch Summary
- Certificate Results
- Gemini Extracted Data
- Forensic Findings

CSV and PDF report exports are not part of this workflow.
