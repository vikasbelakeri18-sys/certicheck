import { useEffect, useRef, useState } from 'react'
import {
  AlertIcon,
  CheckIcon,
  ClipboardCheckIcon,
  LayersIcon,
  QrIcon,
  ScanIcon,
  TextScanIcon,
  UploadIcon,
} from './Icons.jsx'
import './HowItWorks.css'

/*
 * "How CertiCheck Works" section.
 * All visuals are static illustrations. No upload, OCR or analysis happens here.
 */

/* ---------- Step illustrations ---------- */

function UploadVisual() {
  return (
    <div className="hv hv-upload" aria-hidden="true">
      <div className="hv-drop">
        <span className="hv-drop-icon">
          <UploadIcon size={20} />
        </span>
        <span className="hv-drop-text">Drop your certificate here</span>
        <span className="hv-formats">
          <b>PDF</b>
          <b>PNG</b>
          <b>JPG</b>
        </span>
      </div>

      <div className="hv-file">
        <span className="hv-thumb">
          <i />
          <i />
          <i />
        </span>
        <span className="hv-file-info">
          <b>certificate.pdf</b>
          <small>1.2 MB · Ready</small>
          <span className="hv-progress">
            <i />
          </span>
        </span>
      </div>
    </div>
  )
}

const EXTRACTED = [
  ['Recipient', 'Aarav Mehta'],
  ['Course', 'Intro to Data Science'],
  ['Issuer', 'Sample Academy'],
  ['Cert. ID', 'CC-4821-7730'],
  ['Completed', '14 Mar 2024'],
]

function ExtractVisual() {
  return (
    <div className="hv hv-extract" aria-hidden="true">
      <div className="hv-card">
        <div className="hv-card-head">
          <span>
            <TextScanIcon size={14} /> Extracted details
          </span>
          <em>OCR</em>
        </div>
        <ul>
          {EXTRACTED.map(([label, value], i) => (
            <li key={label} style={{ '--i': i }}>
              <small>{label}</small>
              <b>{value}</b>
              <CheckIcon size={13} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const CHECKS = [
  { icon: LayersIcon, label: 'Layout', tone: 'ok' },
  { icon: LayersIcon, label: 'Typography', tone: 'ok' },
  { icon: TextScanIcon, label: 'Text', tone: 'ok' },
  { icon: AlertIcon, label: 'Tampering', tone: 'warn' },
]

function AnalyzeVisual() {
  return (
    <div className="hv hv-analyze" aria-hidden="true">
      <div className="hv-doc">
        <span className="hv-doc-title" />
        <span className="hv-doc-line hv-doc-line--name" />
        <span className="hv-doc-line" />
        <span className="hv-doc-line hv-doc-line--flag">
          <i className="hv-marker" />
        </span>
        <div className="hv-doc-foot">
          <span className="hv-doc-sign" />
          <span className="hv-doc-qr">
            <i />
          </span>
        </div>
        <div className="hv-scan" />
        <span className="hv-bracket hv-bracket--tl" />
        <span className="hv-bracket hv-bracket--br" />
      </div>

      <ul className="hv-checks">
        {CHECKS.map(({ icon: Icon, label, tone }, i) => (
          <li key={label} className={tone} style={{ '--i': i }}>
            <Icon size={14} />
            <span>{label}</span>
            <i />
          </li>
        ))}
      </ul>
    </div>
  )
}

function ReportVisual() {
  return (
    <div className="hv hv-report" aria-hidden="true">
      <div className="hv-card">
        <div className="hv-card-head">
          <span>
            <ClipboardCheckIcon size={14} /> Screening report
          </span>
          <em>Sample</em>
        </div>

        <div className="hv-report-score">
          <div className="hv-ring">
            <svg viewBox="0 0 64 64" width="100%" height="100%">
              <circle className="track" cx="32" cy="32" r="26" />
              <circle
                className="value"
                cx="32"
                cy="32"
                r="26"
                strokeDasharray="163.4"
                strokeDashoffset={163.4 * (1 - 0.64)}
                transform="rotate(-90 32 32)"
              />
            </svg>
            <span>
              <b>64</b>
            </span>
          </div>
          <div className="hv-report-meta">
            <small>Suspiciousness score</small>
            <span className="hv-level">High</span>
          </div>
        </div>

        <ul className="hv-findings">
          <li className="ok">
            <CheckIcon size={12} /> Fields extracted
          </li>
          <li className="warn">
            <AlertIcon size={12} /> Date format inconsistent
          </li>
          <li className="warn">
            <AlertIcon size={12} /> 1 region flagged
          </li>
        </ul>

        <div className="hv-status">Manual review recommended</div>
      </div>
    </div>
  )
}

/* ---------- Step data ---------- */

const STEPS = [
  {
    title: 'Upload Certificate',
    text: 'Upload a certificate as a PDF, PNG or JPG. File type and size are checked first.',
    icon: UploadIcon,
    Visual: UploadVisual,
  },
  {
    title: 'Extract Certificate Details',
    text: 'OCR reads the recipient, course, issuer, ID and date so every field can be reviewed.',
    icon: TextScanIcon,
    Visual: ExtractVisual,
  },
  {
    title: 'Analyze & Verify',
    text: 'AI and document checks review extracted text, typography and possible signs of tampering.',
    icon: ScanIcon,
    Visual: AnalyzeVisual,
  },
  {
    title: 'View Screening Report',
    text: 'Get a suspiciousness score, findings and a clear summary to guide your review.',
    icon: ClipboardCheckIcon,
    Visual: ReportVisual,
  },
]

export default function HowItWorks() {
  const listRef = useRef(null)
  const [visible, setVisible] = useState(false)

  // Reveal the cards when the list scrolls into view
  useEffect(() => {
    const el = listRef.current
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
      { threshold: 0.12 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="how-it-works" className="hiw" aria-labelledby="hiw-title">
      <div className="hiw-bg" aria-hidden="true">
        <div className="hiw-grid" />
        <div className="hiw-glow hiw-glow--left" />
        <div className="hiw-glow hiw-glow--right" />
      </div>

      <div className="container">
        <header className="hiw-header">
          <span className="hiw-eyebrow">How it works</span>
          <h2 id="hiw-title" className="hiw-title">
            How CertiCheck <span>Works</span>
          </h2>
          <p className="hiw-sub">
            From certificate upload to AI-powered screening, understand how CertiCheck evaluates
            documents in a few simple steps.
          </p>
        </header>

        <ol ref={listRef} className={`hiw-steps ${visible ? 'is-visible' : ''}`}>
          {STEPS.map(({ title, text, icon: Icon, Visual }, i) => (
            <li key={title} className="hiw-step" style={{ '--i': i }}>
              <article className="hiw-card">
                <div className="hiw-top">
                  <span className="hiw-num">
                    <small>Step</small>0{i + 1}
                  </span>
                  <span className="hiw-icon">
                    <Icon size={20} />
                  </span>
                </div>

                <div className="hiw-visual">
                  <Visual />
                </div>

                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            </li>
          ))}
        </ol>

        <p className="hiw-note">
          Illustrations are samples only. Scores are estimates of suspiciousness, not proof of
          authenticity or forgery.
        </p>
      </div>
    </section>
  )
}
