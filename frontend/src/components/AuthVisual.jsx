import {
  AlertIcon,
  CheckIcon,
  ClipboardCheckIcon,
  QrIcon,
  ScanIcon,
  SparklesIcon,
  TextScanIcon,
} from './Icons.jsx'
import './AuthVisual.css'

/*
 * Decorative panel for authentication pages.
 * Everything shown is static sample content, no real analysis is running.
 */
const CIRCUMFERENCE = 163.4
const SAMPLE_SCORE = 46

export default function AuthVisual({
  eyebrow = 'AI-powered screening',
  title = (
    <>
      Screen certificates with <span>clarity</span>
    </>
  ),
  text = 'Extract certificate details and review document-forensic indicators in one explainable report.',
}) {
  return (
    <aside className="av">
      <div className="av-bg" aria-hidden="true">
        <div className="av-grid" />
        <div className="av-glow av-glow--indigo" />
        <div className="av-glow av-glow--cyan" />
        <div className="av-ring av-ring--one" />
        <div className="av-ring av-ring--two" />
      </div>

      <div className="av-inner">
        <div className="av-copy">
          <span className="av-eyebrow">
            <SparklesIcon size={14} /> {eyebrow}
          </span>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>

        <div
          className="av-stage"
          role="img"
          aria-label="Illustration of a CertiCheck dashboard showing a sample certificate, a risk score and document and text checks"
        >
          <div className="av-window">
            <div className="av-bar">
              <span className="av-dots">
                <i />
                <i />
                <i />
              </span>
              <b>Certificate analysis</b>
              <em>Sample</em>
            </div>

            <div className="av-body">
              {/* Certificate preview */}
              <div className="av-cert">
                <span className="av-cert-title" />
                <span className="av-cert-name">
                  <i className="av-tag">
                    <CheckIcon size={9} /> Name
                  </i>
                </span>
                <span className="av-cert-line" />
                <span className="av-cert-line av-cert-line--short" />
                <span className="av-cert-date">
                  <i className="av-tag av-tag--warn">
                    <AlertIcon size={9} /> Check
                  </i>
                </span>
                <div className="av-cert-foot">
                  <span className="av-cert-sign" />
                  <span className="av-cert-qr">
                    <i />
                  </span>
                </div>
                <div className="av-scan" />
              </div>

              {/* Score + indicators */}
              <div className="av-side">
                <div className="av-score">
                  <div className="av-gauge">
                    <svg viewBox="0 0 64 64" width="100%" height="100%">
                      <circle className="track" cx="32" cy="32" r="26" />
                      <circle
                        className="value"
                        cx="32"
                        cy="32"
                        r="26"
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={CIRCUMFERENCE * (1 - SAMPLE_SCORE / 100)}
                        transform="rotate(-90 32 32)"
                      />
                    </svg>
                    <span>
                      <b>{SAMPLE_SCORE}</b>
                    </span>
                  </div>
                  <div className="av-score-text">
                    <small>Suspiciousness</small>
                    <span className="av-pill">Moderate</span>
                  </div>
                </div>

                <ul className="av-checks">
                  <li className="ok">
                    <QrIcon size={14} />
                    <span>Document forensics</span>
                    <CheckIcon size={12} />
                  </li>
                  <li className="warn">
                    <ScanIcon size={14} />
                    <span>Document check</span>
                    <AlertIcon size={12} />
                  </li>
                  <li className="ok">
                    <TextScanIcon size={14} />
                    <span>Text extraction</span>
                    <CheckIcon size={12} />
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="av-float av-float--a">
            <span className="av-float-icon">
              <ClipboardCheckIcon size={16} />
            </span>
            <span>
              <b>Report ready</b>
              <small>Findings and summary</small>
            </span>
          </div>

          <div className="av-float av-float--b">
            <span className="av-float-icon av-float-icon--ok">
              <CheckIcon size={14} />
            </span>
            <span>
              <b>Text consistency checked</b>
              <small>Domain recognised</small>
            </span>
          </div>
        </div>

        <p className="av-note">Illustrative sample. Not a real analysis result.</p>
      </div>
    </aside>
  )
}
