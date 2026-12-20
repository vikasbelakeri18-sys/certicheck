# Implementation Notes — NPTEL Workflow Update

## What changed

- Restricted the bulk-screening endpoint and upload interface to NPTEL.
- Replaced the old four-stage batch runner with exactly three stages: text extraction, document analysis, and combined risk assessment.
- Added a CSS-based rotating drill-bit progress indicator.
- Added a dedicated `/dashboard/verification/:certificateId` report page with the original certificate preview, extracted fields, findings, risk explanation, coverage and limitations.
- Routed Dashboard and My Certificates `View` actions to the dedicated report page.
- Expanded Gemini field persistence to include separate Course ID and Course Duration fields, plus assignment and examination marks.
- Added extraction-vs-OCR corroboration indicators and an explainable score calculation.
- Expanded the Excel workbook to include batch summary, certificate results, Gemini extracted data and forensic findings.
- Updated the dashboard metrics and project setup documentation.
- Removed the old QR-based details dialog from the frontend flow.
- Sanitized the backend `.env.example` by removing credential-like commented values found in the uploaded archive.

## Important limitations — do not interpret as completed capabilities

The available repository did not include a trusted, versioned NPTEL reference-template dataset. Therefore, the code does not assert exact official font rules or template coordinates.

The implemented PDF typography check compares the extracted student-name text's PDF font family and font size against document-level dominant values. It is a low-confidence indicator only.

Automated photo editing / ELA / copy-move detection, robust text-position alteration detection, PDF digital-signature validation and incremental-revision analysis are not implemented. These checks are explicitly reported as Not Assessed or Not Reliably Assessed. No fraud verdict is inferred from unavailable checks.

## Checks performed in this workspace

- Python source AST parse: passed.
- TypeScript compiler JSX syntax parse for changed React pages: passed.
- Java compiler syntax-oriented pass: no Java syntax diagnostics were found, but compilation could not be completed because Maven dependencies were not present.
- Frontend production build: not completed because dependency installation timed out; the environment has Node 22.16.0 while the project declares Node 24.12 or newer.
- Maven package build: not completed because Maven Wrapper could not download Maven from Maven Central in this environment.

Run the full production build and live integration tests on a machine with Node 24.12+, Java 21, network access to Maven Central, MySQL, Tesseract, Firebase configuration and a working Gemini API key before using the system with real certificates.
