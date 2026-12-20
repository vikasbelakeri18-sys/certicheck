import { ArrowRightIcon, ScanIcon, SparklesIcon } from './Icons.jsx'
import CertificateVisual from './CertificateVisual.jsx'
import TrustStrip from './TrustStrip.jsx'
import './Hero.css'

export default function Hero() {
  return (
    <section id="home" className="hero">
      {/* Decorative background layers */}
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-grid" />
        <div className="hero-glow hero-glow--indigo" />
        <div className="hero-glow hero-glow--cyan" />
        <div className="hero-ring hero-ring--one" />
        <div className="hero-ring hero-ring--two" />
      </div>

      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <SparklesIcon size={15} />
            AI-powered certificate screening
          </span>

          <h1 className="hero-title">
            Verify Certificates. <span className="hero-title-accent">Detect the Unusual.</span>
          </h1>

          <p className="hero-sub">
            CertiCheck combines AI-powered extraction, OCR, document forensics and risk assessment to
            evaluate certificate authenticity and surface potential inconsistencies, so your team can
            screen faster and focus on the cases that need a closer look.
          </p>

          <div className="hero-cta">
            <a
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary hero-btn"
            >
              <ScanIcon size={18} />
              Analyze Certificate
            </a>
            <a href="#how-it-works" className="btn btn-secondary hero-btn">
              Explore How It Works
              <ArrowRightIcon size={18} />
            </a>
          </div>

          <p className="hero-note">
            Results are an estimate of suspiciousness, not proof. Official verification is always the
            final word.
          </p>
        </div>

        <div className="hero-visual">
          <CertificateVisual />
        </div>
      </div>

      <TrustStrip />
    </section>
  )
}
