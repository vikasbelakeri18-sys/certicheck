import { useEffect, useRef, useState } from 'react'
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CompareIcon,
  FileTextIcon,
  QrIcon,
  ScanIcon,
  SparklesIcon,
  TextScanIcon,
} from './Icons.jsx'
import './Features.css'

/*
 * Features section.
 * Every illustration below is a static sample. No feature is actually running here.
 */

/* ---------- 1. OCR ---------- */
const OCR_ROWS = [
  ['Recipient', 'Aarav Mehta'],
  ['Course', 'Intro to Data Science'],
  ['Issuer', 'Sample Academy'],
  ['Certificate ID', 'CC-4821-7730'],
  ['Completed', '14 Mar 2024'],
]

function OcrVisual() {
  return (
    <div className="fv fv-ocr" aria-hidden="true">
      <div className="fv-ocr-paper">
        {OCR_ROWS.map(([label, value], i) => (
          <div className="fv-ocr-row" key={label} style={{ '--r': i }}>
            <small>{label}</small>
            <span>{value}</span>
          </div>
        ))}
        <i className="fv-ocr-scan" />
      </div>
    </div>
  )
}

/* ---------- 2. Typography ---------- */
const QR_PATTERN = [
  '111010111',
  '100010101',
  '101011101',
  '101010011',
  '000101000',
  '110010111',
  '011001101',
  '100110011',
  '111010101',
]

function QrVisual() {
  return (
    <div className="fv fv-qr" aria-hidden="true">
      <div className="fv-qr-code">
        <div className="fv-qr-grid">
          {QR_PATTERN.flatMap((row, r) =>
            row.split('').map((c, i) => <i key={`${r}-${i}`} className={c === '1' ? 'on' : ''} />)
          )}
        </div>
        <span className="fv-qr-b fv-qr-b--tl" />
        <span className="fv-qr-b fv-qr-b--tr" />
        <span className="fv-qr-b fv-qr-b--bl" />
        <span className="fv-qr-b fv-qr-b--br" />
      </div>

      <ArrowRightIcon size={16} className="fv-qr-arrow" />

      <div className="fv-qr-out">
        <small>Decoded content</small>
        <b>verify.sample.org/c/…</b>
        <ul>
          <li>
            <CheckIcon size={11} /> Domain recognised
          </li>
          <li>
            <CheckIcon size={11} /> ID consistent
          </li>
        </ul>
      </div>
    </div>
  )
}

/* ---------- 3. Tampering ---------- */
const TAMPER_BARS = [
  ['Compression', '68%', 'hi'],
  ['Cloning', '16%', 'lo'],
  ['Alignment', '42%', 'mid'],
]

function TamperVisual() {
  return (
    <div className="fv fv-tamper" aria-hidden="true">
      <div className="fv-tamper-doc">
        <span className="fv-t-title" />
        <span className="fv-t-line" />
        <span className="fv-t-line fv-t-line--short" />
        <span className="fv-t-line fv-t-line--hot" />
        <span className="fv-t-line" />
        <i className="fv-heat" />
        <i className="fv-flag">
          <em>Possible edit</em>
        </i>
      </div>

      <ul className="fv-tamper-list">
        {TAMPER_BARS.map(([label, w, tone]) => (
          <li key={label}>
            <small>{label}</small>
            <span className={`fv-meter ${tone}`}>
              <i style={{ '--w': w }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- 4. Consistency ---------- */
const COMPARE_ROWS = [
  { field: 'Name', a: 'Aarav Mehta', b: 'Aarav Mehta', ok: true },
  { field: 'Cert. ID', a: 'CC-4821-7730', b: 'CC-4821-7730', ok: true },
  { field: 'Score', a: '82%', b: '62%', ok: false },
]

function CompareVisual() {
  return (
    <div className="fv fv-compare" aria-hidden="true">
      <div className="fv-compare-table">
        <div className="fv-compare-head">
          <span>Field</span>
          <span>Certificate</span>
          <span>QR / record</span>
          <span />
        </div>
        {COMPARE_ROWS.map(({ field, a, b, ok }) => (
          <div key={field} className={`fv-compare-row ${ok ? 'ok' : 'bad'}`}>
            <small>{field}</small>
            <b>{a}</b>
            <b>{b}</b>
            <span>{ok ? <CheckIcon size={11} /> : <AlertIcon size={11} />}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- 5. AI score ---------- */
// Gauge: semicircle of radius 50 centred at (60, 60). value 0..100 -> point on the arc.
function polar(v, r = 50) {
  const t = Math.PI * (1 - v / 100)
  return [60 + r * Math.cos(t), 60 - r * Math.sin(t)]
}

function arc(from, to) {
  const [x1, y1] = polar(from)
  const [x2, y2] = polar(to)
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A 50 50 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

const BANDS = [
  { from: 1.5, to: 28.5, color: '#10b981' }, // low
  { from: 31.5, to: 58.5, color: '#f59e0b' }, // moderate
  { from: 61.5, to: 78.5, color: '#f97316' }, // high
  { from: 81.5, to: 98.5, color: '#ef4444' }, // very high
]
const SAMPLE_SCORE = 46

function ScoreVisual() {
  const angle = -90 + SAMPLE_SCORE * 1.8
  return (
    <div className="fv fv-score" aria-hidden="true">
      <svg viewBox="0 0 120 70" className="fv-gauge">
        {BANDS.map((b) => (
          <path key={b.color} d={arc(b.from, b.to)} stroke={b.color} className="fv-band" />
        ))}
        <g className="fv-needle" style={{ '--a': `${angle}deg` }}>
          <line x1="60" y1="60" x2="60" y2="26" />
          <circle cx="60" cy="60" r="4.5" />
        </g>
      </svg>
      <div className="fv-score-read">
        <b>{SAMPLE_SCORE}</b>
        <small>/100</small>
        <span className="fv-score-pill">Moderate</span>
      </div>
    </div>
  )
}

/* ---------- 6. Report ---------- */
function ReportVisual() {
  return (
    <div className="fv fv-report" aria-hidden="true">
      <div className="fv-report-doc">
        <div className="fv-report-head">
          <span>
            <FileTextIcon size={13} /> Screening report
          </span>
          <em>Review</em>
        </div>
        <ul>
          <li>
            <i className="ok" />
            <span>Fields extracted</span>
            <b>7 / 7</b>
          </li>
          <li>
            <i className="warn" />
            <span>Flagged fields</span>
            <b>2</b>
          </li>
          <li>
            <i className="info" />
            <span>Verification</span>
            <b>Not verified</b>
          </li>
        </ul>
      </div>
    </div>
  )
}

/* ---------- Feature data ---------- */
const FEATURES = [
  {
    title: 'OCR Data Extraction',
    text: 'Automatically extract key details and highlight the recipient name, course title, issuer, certificate ID and completion date.',
    icon: TextScanIcon,
    accent: '#4f46e5',
    soft: '#eef2ff',
    Visual: OcrVisual,
  },
  {
    title: 'Typography & Layout Analysis',
    text: 'Inspect available PDF text fonts, font sizes and recipient-name typography for unusual differences.',
    icon: ScanIcon,
    accent: '#0891b2',
    soft: '#e6f8fc',
    Visual: TamperVisual,
  },
  {
    title: 'Document Tampering Detection',
    text: 'Examine visual irregularities, editing patterns, text alignment and image inconsistencies to surface possible tampering indicators.',
    icon: ScanIcon,
    accent: '#ea580c',
    soft: '#fff3e8',
    Visual: TamperVisual,
  },
  {
    title: 'Information Consistency Check',
    text: 'Cross-check Gemini-extracted certificate fields against the OCR text and highlight details that need manual review.',
    icon: CompareIcon,
    accent: '#059669',
    soft: '#e8faf2',
    Visual: CompareVisual,
  },
  {
    title: 'AI Suspiciousness Assessment',
    text: 'Get an explainable suspiciousness score built from multiple screening signals, with a clear classification.',
    icon: SparklesIcon,
    accent: '#7c3aed',
    soft: '#f3edff',
    Visual: ScoreVisual,
  },
  {
    title: 'Detailed Screening Report',
    text: 'View extracted certificate details, forensic indicators, risk explanations and the original document in one report.',
    icon: FileTextIcon,
    accent: '#2563eb',
    soft: '#eaf1ff',
    Visual: ReportVisual,
  },
]

export default function Features() {
  const gridRef = useRef(null)
  const [visible, setVisible] = useState(false)

  // Reveal cards when the grid scrolls into view
  useEffect(() => {
    const el = gridRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.08 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="features" className="fx" aria-labelledby="fx-title">
      <div className="fx-bg" aria-hidden="true">
        <div className="fx-band" />
        <div className="fx-shape fx-shape--one" />
        <div className="fx-shape fx-shape--two" />
        <div className="fx-glow fx-glow--indigo" />
        <div className="fx-glow fx-glow--cyan" />
      </div>

      <div className="container">
        <header className="fx-header">
          <span className="fx-eyebrow">Features</span>
          <h2 id="fx-title" className="fx-title">
            Powerful Intelligence. <span>Smarter Verification.</span>
          </h2>
          <p className="fx-sub">
            Multiple layers of intelligent analysis help uncover inconsistencies and potential
            certificate manipulation.
          </p>
        </header>

        <div ref={gridRef} className={`fx-grid ${visible ? 'is-visible' : ''}`}>
          {FEATURES.map(({ title, text, icon: Icon, accent, soft, Visual }, i) => (
            <article
              key={title}
              className="fx-card"
              style={{ '--accent': accent, '--soft': soft, '--i': i }}
            >
              <div className="fx-card-inner">
                <div className="fx-icon">
                  <Icon size={22} />
                </div>

                <div className="fx-visual">
                  <Visual />
                </div>

                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="fx-note">
          Illustrations are samples only. CertiCheck estimates suspiciousness and does not replace
          official verification.
        </p>
      </div>
    </section>
  )
}
