import { AlertIcon, AwardIcon, CheckIcon, QrIcon, ShieldCheckIcon, TextScanIcon } from './Icons.jsx'
import './CertificateVisual.css'

/*
 * Decorative hero visual. Everything here is static sample content that shows
 * what an analysis looks like. No real certificate is analysed on this page.
 */

// Ring gauge geometry: r = 26 -> circumference ~ 163.4
const CIRCUMFERENCE = 163.4
const SAMPLE_SCORE = 46

// Fixed pattern for the mock QR code (1 = dark module)
const QR_PATTERN = [
  '1111101011',
  '1000101101',
  '1011100110',
  '1011101011',
  '1000100100',
  '1111101101',
  '0000000110',
  '1101011001',
  '0110100111',
  '1011010010',
]

function MockQr() {
  return (
    <div className="cv-qr" aria-hidden="true">
      {QR_PATTERN.flatMap((row, r) =>
        row.split('').map((c, i) => <i key={`${r}-${i}`} className={c === '1' ? 'on' : ''} />)
      )}
    </div>
  )
}

export default function CertificateVisual() {
  return (
    <figure
      className="cv"
      role="img"
      aria-label="Illustration of a sample certificate being analyzed by CertiCheck, with extracted fields, a typography check, one flagged region and a suspiciousness score"
    >
      <div className="cv-stage">
        <div className="cv-halo" />

        {/* ---------- Certificate card ---------- */}
        <div className="cv-cert">
          <span className="cv-corner cv-corner--tl" />
          <span className="cv-corner cv-corner--tr" />
          <span className="cv-corner cv-corner--bl" />
          <span className="cv-corner cv-corner--br" />

          <div className="cv-paper">
            <div className="cv-paper-border" />

            <header className="cv-head">
              <span className="cv-seal">
                <AwardIcon size={18} />
              </span>
              <div>
                <b>CERTIFICATE</b>
                <small>OF COMPLETION</small>
              </div>
            </header>

            <p className="cv-lead">This is to certify that</p>

            <p className="cv-name">
              <span className="cv-field cv-field--ok">
                Aarav Mehta
                <i className="cv-tag">
                  <CheckIcon size={10} /> Name
                </i>
              </span>
            </p>

            <p className="cv-lead">has successfully completed the course</p>
            <p className="cv-course">Introduction to Data Science</p>

            <div className="cv-foot">
              <div className="cv-meta">
                <span>
                  Date:{' '}
                  <span className="cv-field cv-field--warn">
                    14 Mar 2O24
                    <i className="cv-tag">
                      <AlertIcon size={10} /> Check
                    </i>
                  </span>
                </span>
                <span>ID: CC-4821-7730</span>
                <span className="cv-sign">Dr. R. Iyer</span>
              </div>

              <div className="cv-qr-wrap">
                <MockQr />
                <span className="cv-qr-frame" />
              </div>
            </div>
          </div>

          {/* Scanning effect */}
          <div className="cv-scan-wrap">
            <div className="cv-scan" />
          </div>
        </div>

        {/* ---------- Floating UI ---------- */}
        <div className="cv-float cv-chip cv-chip--ocr">
          <TextScanIcon size={15} />
          <span>
            OCR <b>7 fields</b> extracted
          </span>
        </div>

        <div className="cv-float cv-chip cv-chip--qr">
          <QrIcon size={15} />
          <span>Font consistency checked</span>
        </div>

        <div className="cv-float cv-chip cv-chip--flag">
          <AlertIcon size={15} />
          <span>1 region flagged</span>
        </div>

        <aside className="cv-float cv-score" aria-label="Sample suspiciousness score">
          <div className="cv-ring">
            <svg viewBox="0 0 64 64" width="100%" height="100%">
              <circle className="cv-ring-track" cx="32" cy="32" r="26" />
              <circle
                className="cv-ring-value"
                cx="32"
                cy="32"
                r="26"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - SAMPLE_SCORE / 100)}
                transform="rotate(-90 32 32)"
              />
            </svg>
            <div className="cv-ring-text">
              <b>{SAMPLE_SCORE}</b>
              <small>/100</small>
            </div>
          </div>
          <div className="cv-score-info">
            <span className="cv-score-label">Suspiciousness score</span>
            <span className="cv-pill">Moderate</span>
          </div>
          <div className="cv-bars">
            <label>
              <span>Forensics</span>
              <i style={{ '--w': '62%' }} />
            </label>
            <label>
              <span>Fields</span>
              <i style={{ '--w': '30%' }} />
            </label>
            <label>
              <span>Font check</span>
              <i style={{ '--w': '18%' }} />
            </label>
          </div>
        </aside>

        <aside className="cv-float cv-checks" aria-label="Sample analysis progress">
          <div className="cv-checks-head">
            <span className="cv-pulse" />
            <b>AI analysis</b>
            <ShieldCheckIcon size={15} />
          </div>
          <ul>
            <li className="done">
              <CheckIcon size={13} /> Text extracted (OCR)
            </li>
            <li className="done">
              <CheckIcon size={13} /> Typography comparison
            </li>
            <li className="warn">
              <AlertIcon size={13} /> Image forensics
            </li>
            <li className="busy">
              <span className="cv-dots">
                <i />
                <i />
                <i />
              </span>
              Matching fields
            </li>
          </ul>
        </aside>
      </div>

      <figcaption className="cv-caption">Illustrative sample. Not a real analysis result.</figcaption>
    </figure>
  )
}
