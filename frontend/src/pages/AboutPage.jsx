import { useEffect, useRef, useState } from 'react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import {
  AlertIcon,
  AwardIcon,
  BriefcaseIcon,
  BuildingIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ClockIcon,
  EyeIcon,
  GraduationIcon,
  InfoIcon,
  LayersIcon,
  QrIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
  TextScanIcon,
} from '../components/Icons.jsx'
import './AboutPage.css'

/* Fades an element in once it scrolls into view */
function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? 'is-in' : ''} ${className}`}
      style={{ '--d': `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

function SectionHeader({ eyebrow, title, children, id }) {
  return (
    <Reveal as="header" className="ab-header">
      <span className="ab-eyebrow">{eyebrow}</span>
      <h2 id={id} className="ab-h2">
        {title}
      </h2>
      {children && <p className="ab-lead">{children}</p>}
    </Reveal>
  )
}

/* ---------- Content ---------- */
const GLANCE = [
  { icon: TextScanIcon, title: 'Text extraction', text: 'Reads key certificate details' },
  { icon: QrIcon, title: 'Typography analysis', text: 'Checks available font, size and text-position differences' },
  { icon: LayersIcon, title: 'Document forensics', text: 'Looks for visual irregularities' },
  { icon: SparklesIcon, title: 'Explainable results', text: 'Shows what was flagged and why' },
]

const CHALLENGES = [
  'Large volumes of certificates arriving at once',
  'Repetitive manual copying and comparison of details',
  'Subtle edits that are hard to notice by eye',
  'Inconsistent review standards between reviewers',
]

const NEEDS = [
  { icon: TextScanIcon, text: 'Automated text extraction' },
  { icon: QrIcon, text: 'Typography analysis' },
  { icon: LayersIcon, text: 'Document analysis for visual irregularities' },
  { icon: ClipboardCheckIcon, text: 'Consistency checks across extracted details' },
]

const APPROACH = [
  {
    icon: TextScanIcon,
    title: 'Text & Data Extraction',
    text: 'OCR reads the recipient, course, issuer, certificate ID and dates so details can be reviewed and compared.',
    accent: '#4f46e5',
    soft: '#eef2ff',
  },
  {
    icon: QrIcon,
    title: 'Typography & Layout Analysis',
    text: 'Available PDF text typography is inspected for unusual differences; this is a review indicator rather than proof of editing.',
    accent: '#0891b2',
    soft: '#e6f8fc',
  },
  {
    icon: LayersIcon,
    title: 'Document Forensics',
    text: 'Image analysis looks for visual irregularities, alignment issues and editing traces that may point to manipulation.',
    accent: '#ea580c',
    soft: '#fff3e8',
  },
  {
    icon: SparklesIcon,
    title: 'Explainable Screening Results',
    text: 'Every score comes with the findings behind it, so reviewers can see what was flagged and why.',
    accent: '#7c3aed',
    soft: '#f3edff',
  },
]

const AUDIENCE = [
  {
    icon: GraduationIcon,
    title: 'Educational Institutions',
    text: 'Screen course and completion certificates submitted for admissions, credit transfer and student records.',
  },
  {
    icon: BriefcaseIcon,
    title: 'Recruiters & HR Teams',
    text: 'Add a structured first check to candidate credential reviews before deeper verification.',
  },
  {
    icon: AwardIcon,
    title: 'Certification Reviewers',
    text: 'Prioritise documents that show inconsistencies and keep review findings consistent.',
  },
  {
    icon: BuildingIcon,
    title: 'Organizations Managing Credential Verification',
    text: 'Support high-volume credential workflows with a repeatable screening step.',
  },
]

const PRINCIPLES = [
  {
    icon: ScaleIcon,
    title: 'Scores are indicators, not proof',
    text: 'A suspiciousness score estimates how unusual a certificate appears. It is not evidence of fraud.',
  },
  {
    icon: AlertIcon,
    title: 'Never reject on a score alone',
    text: 'A certificate should not be rejected solely because of an automated screening result.',
  },
  {
    icon: InfoIcon,
    title: 'Missing data is not fraud',
    text: 'When verification data is unavailable, a field is marked unverified. That does not mean the certificate is fraudulent.',
  },
  {
    icon: EyeIcon,
    title: 'Keep people in the loop',
    text: 'Human review should be part of interpreting results, alongside official verification where it is available.',
  },
]

export default function AboutPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'About CertiCheck | CertiCheck'
    window.scrollTo(0, 0)
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="about">
      <Navbar basePath="/" />

      <main>
        {/* ---------- 1. About CertiCheck ---------- */}
        <section className="ab-hero" aria-labelledby="ab-title">
          <div className="ab-hero-bg" aria-hidden="true">
            <div className="ab-hero-grid" />
            <div className="ab-glow ab-glow--indigo" />
            <div className="ab-glow ab-glow--cyan" />
          </div>

          <div className="container ab-hero-inner">
            <div className="ab-hero-copy">
              <span className="ab-eyebrow">About</span>
              <h1 id="ab-title" className="ab-h1">
                About <span>CertiCheck</span>
              </h1>
              <p className="ab-hero-lead">
                CertiCheck is an AI-powered certificate screening platform designed to help identify
                potential certificate manipulation, inconsistencies and verification concerns.
              </p>
              <p className="ab-body">
                It brings text extraction, Typography analysis, document forensics and consistency checks
                together in one structured review, so reviewers can quickly see which certificates
                deserve a closer look, and why.
              </p>
            </div>

            <aside className="ab-glance" aria-label="CertiCheck at a glance">
              <div className="ab-glance-head">
                <span className="ab-glance-mark">
                  <ShieldCheckIcon size={18} />
                </span>
                <b>CertiCheck at a glance</b>
              </div>
              <ul>
                {GLANCE.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} style={{ '--i': i }}>
                    <span className="ab-glance-icon">
                      <Icon size={18} />
                    </span>
                    <span>
                      <strong>{title}</strong>
                      <small>{text}</small>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="ab-glance-foot">
                <EyeIcon size={14} /> Built to assist human review
              </div>
            </aside>
          </div>
        </section>

        {/* ---------- 2. Our Mission ---------- */}
        <section className="ab-section" aria-labelledby="ab-mission">
          <div className="container ab-split">
            <Reveal className="ab-split-copy">
              <span className="ab-eyebrow">Our mission</span>
              <h2 id="ab-mission" className="ab-h2">
                Our Mission
              </h2>
              <p className="ab-body">
                Our goal is to make certificate screening more efficient, structured and
                technology-assisted. CertiCheck gives reviewers consistent, explainable signals so they
                can spend their time on the certificates that genuinely need attention.
              </p>
              <p className="ab-body">
                We build for screening, not for verdicts. The platform highlights what looks unusual
                and leaves the decision with the people who are responsible for it.
              </p>
            </Reveal>

            <Reveal className="ab-callout" delay={120}>
              <span className="ab-callout-icon">
                <TargetIcon size={24} />
              </span>
              <h3>Screening assistance, not a guarantee</h3>
              <p>
                CertiCheck helps you decide where to look. It does not certify that a document is
                genuine or fake. Official verification remains the final authority.
              </p>
              <div className="ab-callout-tags">
                <span>Assist</span>
                <span>Explain</span>
                <span>Support review</span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- 3. Why CertiCheck Was Built ---------- */}
        <section className="ab-section ab-section--tint" aria-labelledby="ab-why">
          <div className="container">
            <SectionHeader eyebrow="Why we built it" title="Why CertiCheck Was Built" id="ab-why">
              Reviewing certificates by hand does not scale. Each document has to be read, its details
              copied and its appearance inspected, often across supported certificate formats and
              issuers.
            </SectionHeader>

            <div className="ab-why-grid">
              <Reveal className="ab-panel">
                <h3>
                  <span className="ab-panel-icon ab-panel-icon--warn">
                    <ClockIcon size={18} />
                  </span>
                  The challenge of manual review
                </h3>
                <ul className="ab-list">
                  {CHALLENGES.map((c) => (
                    <li key={c}>
                      <i className="ab-dot ab-dot--warn" />
                      {c}
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal className="ab-panel" delay={120}>
                <h3>
                  <span className="ab-panel-icon">
                    <CheckIcon size={18} />
                  </span>
                  What reviewers need
                </h3>
                <ul className="ab-list ab-list--icons">
                  {NEEDS.map(({ icon: Icon, text }) => (
                    <li key={text}>
                      <span className="ab-mini-icon">
                        <Icon size={15} />
                      </span>
                      {text}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------- 4. Our Approach ---------- */}
        <section className="ab-section" aria-labelledby="ab-approach">
          <div className="container">
            <SectionHeader eyebrow="Our approach" title="Our Approach" id="ab-approach">
              Several layers of analysis work together, each one adding a different signal to the
              screening result.
            </SectionHeader>

            <div className="ab-grid ab-grid--4">
              {APPROACH.map(({ icon: Icon, title, text, accent, soft }, i) => (
                <Reveal
                  key={title}
                  className="ab-card"
                  delay={i * 90}
                  style={{ '--accent': accent, '--soft': soft }}
                >
                  <span className="ab-card-icon">
                    <Icon size={22} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- 5. Who Can Benefit ---------- */}
        <section className="ab-section ab-section--tint" aria-labelledby="ab-who">
          <div className="container">
            <SectionHeader eyebrow="Audience" title="Who Can Benefit" id="ab-who">
              Anyone who needs a faster, more consistent first look at course and completion
              certificates.
            </SectionHeader>

            <div className="ab-grid ab-grid--4">
              {AUDIENCE.map(({ icon: Icon, title, text }, i) => (
                <Reveal key={title} className="ab-card ab-card--audience" delay={i * 90}>
                  <span className="ab-card-icon">
                    <Icon size={22} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- 6. Responsible Screening ---------- */}
        <section className="ab-section ab-section--last" aria-labelledby="ab-resp">
          <div className="container">
            <Reveal className="ab-resp">
              <div className="ab-resp-bg" aria-hidden="true" />
              <header className="ab-resp-head">
                <span className="ab-resp-eyebrow">
                  <ScaleIcon size={14} /> Responsible use
                </span>
                <h2 id="ab-resp" className="ab-resp-title">
                  Responsible <span>Screening</span>
                </h2>
                <p>
                  Automated screening is a starting point for review. These principles guide how
                  CertiCheck results should be read.
                </p>
              </header>

              <div className="ab-resp-grid">
                {PRINCIPLES.map(({ icon: Icon, title, text }, i) => (
                  <div key={title} className="ab-resp-item" style={{ '--i': i }}>
                    <span className="ab-resp-icon">
                      <Icon size={20} />
                    </span>
                    <div>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
