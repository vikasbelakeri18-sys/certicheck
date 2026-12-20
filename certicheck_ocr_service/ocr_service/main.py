from __future__ import annotations
from dotenv import load_dotenv


import io
import json
import os
import re
import shutil
import tempfile
from pathlib import Path
from typing import Any

import fitz  # PyMuPDF
import httpx
import pytesseract
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps
from pydantic import BaseModel

APP_NAME = "CertiCheck OCR Service"
load_dotenv()
MAX_UPLOAD_MB = int(os.getenv("OCR_MAX_UPLOAD_MB", "20"))
MAX_PDF_PAGES = int(os.getenv("OCR_MAX_PDF_PAGES", "30"))
OCR_LANGUAGE = os.getenv("TESSERACT_LANG", "eng")
TESSERACT_CMD = os.getenv("TESSERACT_CMD", "").strip()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

if TESSERACT_CMD:
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD

app = FastAPI(title=APP_NAME, version="1.0.0")

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "OCR_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPPORTED_TYPES = {
    ".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"
}


class StructureRequest(BaseModel):
    text: str


def _check_tesseract() -> None:
    executable = TESSERACT_CMD or shutil.which("tesseract")
    if not executable:
        raise RuntimeError(
            "Tesseract OCR was not found. Install Tesseract and set TESSERACT_CMD "
            "to the full path of tesseract.exe."
        )


def _ocr_image(image: Image.Image) -> dict[str, Any]:
    image = ImageOps.exif_transpose(image)
    image = ImageOps.grayscale(image)
    # Mild contrast enhancement helps many scanned certificates without modifying source files.
    image = ImageOps.autocontrast(image)
    data = pytesseract.image_to_data(
        image,
        lang=OCR_LANGUAGE,
        config="--oem 3 --psm 6",
        output_type=pytesseract.Output.DICT,
    )
    words = []
    confidences = []
    for word, conf in zip(data.get("text", []), data.get("conf", [])):
        word = (word or "").strip()
        try:
            score = float(conf)
        except (TypeError, ValueError):
            score = -1
        if word:
            words.append(word)
            if score >= 0:
                confidences.append(score)
    return {
        "text": " ".join(words).strip(),
        "average_confidence": round(sum(confidences) / len(confidences), 2) if confidences else None,
    }


def _extract_image_bytes(raw: bytes) -> dict[str, Any]:
    _check_tesseract()
    try:
        with Image.open(io.BytesIO(raw)) as img:
            result = _ocr_image(img.copy())
        return {
            "text": result["text"],
            "method": "tesseract_ocr",
            "pages": [{"page": 1, "method": "tesseract_ocr",
                       "average_confidence": result["average_confidence"]}],
        }
    except Exception as exc:
        raise ValueError(f"Could not read or OCR the image: {exc}") from exc


def _extract_pdf_bytes(raw: bytes) -> dict[str, Any]:
    try:
        doc = fitz.open(stream=raw, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"Could not open PDF: {exc}") from exc

    if doc.page_count > MAX_PDF_PAGES:
        doc.close()
        raise ValueError(f"PDF has {doc.page_count} pages; limit is {MAX_PDF_PAGES} pages.")

    page_results = []
    combined = []
    try:
        for index, page in enumerate(doc):
            text = (page.get_text("text") or "").strip()
            # OCR if the PDF page has little/no selectable text.
            if len(re.sub(r"\s+", "", text)) < 35:
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                image = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr = _ocr_image(image)
                text = ocr["text"]
                method = "tesseract_ocr"
                confidence = ocr["average_confidence"]
            else:
                method = "pdf_text_layer"
                confidence = None
            page_results.append({
                "page": index + 1,
                "method": method,
                "average_confidence": confidence,
                "text": text,
            })
            if text:
                combined.append(f"[Page {index + 1}]\n{text}")
    finally:
        doc.close()

    methods = {p["method"] for p in page_results}
    method = "mixed" if len(methods) > 1 else (next(iter(methods)) if methods else "none")
    return {"text": "\n\n".join(combined).strip(), "method": method, "pages": page_results}


async def _gemini_structure(text: str, organization: str = "") -> dict[str, Any]:
    if not GEMINI_API_KEY:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Set it in the terminal before starting "
            "the OCR service, or use the extract-only endpoint."
        )
    if not text.strip():
        raise ValueError("No text was extracted; Gemini cannot structure an empty document.")

    organization = organization.strip().upper()
    if organization != "NPTEL":
        raise ValueError("CertiCheck currently supports NPTEL certificates only.")
    organization_rules = ""
    if organization == "NPTEL":
        organization_rules = """
NPTEL-specific rules:
- Student name is usually the printed certificate recipient.
- Certificate ID or Roll No may appear as NPTEL26...
- Preserve assignment marks, examination marks, percentage, duration and the verification period if printed.
"""
    prompt = """Extract certificate information from the OCR text below.
Return ONLY valid JSON with this exact shape:
{
  "student_name": null,
  "course_name": null,
  "course_id": null,
  "course_duration": null,
  "issuing_organization": null,
  "certificate_id": null,
  "completion_date": null,
  "issue_date": null,
  "grade_or_score": null,
  "assignment_marks": null,
  "examination_marks": null,
  "other_details": [],
  "uncertain_fields": []
}
Rules:
- Use null when a value is absent or unclear.
- Do not invent, correct, or infer missing values.
- Preserve names, IDs, dates, and scores as printed.
- Put ambiguous or conflicting fields in uncertain_fields.
- This is extraction only. Do not decide whether the certificate is genuine.
""" + organization_rules + """
OCR TEXT:
""" + text[:45000]

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    }
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(url, json=payload)
        if response.status_code >= 400:
            detail = response.text[:1500]
            raise RuntimeError(f"Gemini API returned HTTP {response.status_code}: {detail}")
        data = response.json()

    try:
        candidate_text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(candidate_text)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
        raise RuntimeError("Gemini returned an unexpected response; could not parse JSON.") from exc


async def _read_upload(file: UploadFile) -> tuple[bytes, str, str]:
    filename = Path(file.filename or "upload").name
    suffix = Path(filename).suffix.lower()
    if suffix not in SUPPORTED_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload PDF, PNG, JPG, JPEG, TIFF, BMP, or WEBP."
        )
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_UPLOAD_MB} MB limit.")
    return raw, filename, suffix


async def _extract(raw: bytes, filename: str, suffix: str) -> dict[str, Any]:
    try:
        result = _extract_pdf_bytes(raw) if suffix == ".pdf" else _extract_image_bytes(raw)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return {
        "success": True,
        "filename": filename,
        "extraction_method": result["method"],
        "text": result["text"],
        "pages": result["pages"],
        "character_count": len(result["text"]),
        "note": "OCR/text extraction is not certificate authenticity verification.",
    }


@app.get("/")
async def root():
    return {"service": APP_NAME, "status": "running", "docs": "/docs"}


@app.get("/health")
async def health():
    tesseract_path = TESSERACT_CMD or shutil.which("tesseract")
    return {
        "status": "ok",
        "service": APP_NAME,
        "tesseract_available": bool(tesseract_path),
        "tesseract_path": tesseract_path,
        "gemini_configured": bool(GEMINI_API_KEY),
        "gemini_model": GEMINI_MODEL,
    }


@app.post("/api/ocr/extract")
async def extract_text(file: UploadFile = File(...)):
    raw, filename, suffix = await _read_upload(file)
    return await _extract(raw, filename, suffix)


@app.post("/api/ocr/extract-and-structure")
async def extract_and_structure(
    file: UploadFile = File(...),
    organization: str = Form(""),
):
    raw, filename, suffix = await _read_upload(file)
    extracted = await _extract(raw, filename, suffix)
    try:
        structured = await _gemini_structure(extracted["text"], organization)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return {
        **extracted,
        "structured_data": structured,
        "note": "AI-assisted field extraction only; this is not an authenticity verdict.",
    }


@app.post("/api/ocr/structure")
async def structure_existing_text(request: StructureRequest):
    if len(request.text) > 45000:
        raise HTTPException(status_code=413, detail="Text exceeds the 45,000-character limit.")
    try:
        result = await _gemini_structure(request.text)
        return {"success": True, "structured_data": result}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
