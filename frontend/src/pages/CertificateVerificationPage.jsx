import { useEffect, useMemo, useState } from 'react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { API_BASE_URL } from '../api/users.js'
import './CertificateVerificationPage.css'

const FIELD_LABELS = [
  ['studentName', 'Student name'],
  ['courseName', 'Course name'],
  ['courseId', 'Course ID'],
  ['certificateId', 'Certificate ID / Roll number'],
  ['courseDuration', 'Course duration'],
  ['gradeOrScore', 'Obtained marks / score'],
  ['completionDate', 'Completion date'],
  ['issueDate', 'Issue date'],
  ['assignmentMarks', 'Assignment marks'],
  ['examinationMarks', 'Examination marks'],
  ['issuingOrganization', 'Issuing organization'],
]

function pretty(value) {
  if (value == null || value === '') return 'Not detected'
  if (typeof value === 'object') return JSON.stringify(value, null, 2)
  return String(value)
}

function riskClass(level) {
  return (level || 'incomplete').toLowerCase().replaceAll('_', '-')
}

export default function CertificateVerificationPage({ user, certificateId }) {
  const [record, setRecord] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewType, setPreviewType] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    async function load() {
      try {
        const token = await user.getIdToken()
        const headers = { Authorization: `Bearer ${token}` }
        const [detailResponse, fileResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/api/screening/certificates/${certificateId}`, { headers }),
          fetch(`${API_BASE_URL}/api/screening/certificates/${certificateId}/file`, { headers }),
        ])
        const detail = await detailResponse.json()
        if (!detailResponse.ok) throw new Error(detail.message || 'Certificate report could not be loaded.')
        if (!fileResponse.ok) throw new Error('The original certificate could not be opened.')
        const blob = await fileResponse.blob()
        objectUrl = URL.createObjectURL(blob)
        if (active) {
          setRecord(detail)
          setPreviewUrl(objectUrl)
          setPreviewType(blob.type)
        }
      } catch (e) {
        if (active) setError(e.message || 'Unable to load certificate report.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [user, certificateId])

  const forensic = record?.forensicReport || {}
  const findings = Array.isArray(record?.findings) ? record.findings : []
  const extracted = useMemo(() => record?.geminiStructuredJson || {}, [record])
  const isPdf = previewType.includes('pdf') || record?.fileName?.toLowerCase().endsWith('.pdf')

  if (loading) return <DashboardLayout user={user} activePath="/dashboard/upload" title="Certificate report"><div className="report-loading">Loading certificate analysis…</div></DashboardLayout>
  if (error) return <DashboardLayout user={user} activePath="/dashboard/upload" title="Certificate report"><div className="report-error" role="alert">{error}<p><a href="/dashboard/upload">Return to screening</a></p></div></DashboardLayout>
  if (!record) return null

  return (
    <DashboardLayout user={user} activePath="/dashboard/upload" title="Certificate analysis report">
      <main className="verification-report">
        <div className="report-topbar">
          <a className="report-back" href="/dashboard/upload">← Back to results</a>
          <span className="report-reference">CERTICHECK / NPTEL ANALYSIS</span>
        </div>
        <header className="report-heading">
          <div>
            <span className="section-eyebrow">Certificate analysis report</span>
            <h1>{record.fileName}</h1>
            <p>Analysis of extracted certificate information and available document-forensic indicators.</p>
          </div>
          <span className={`risk-pill risk-pill--${riskClass(record.riskLevel)}`}>{record.riskLevel || 'INCOMPLETE'}</span>
        </header>

        <section className="report-score-grid">
          <article className="report-score-card">
            <div className={`report-score-ring report-score-ring--${riskClass(record.riskLevel)}`} style={{ '--score': `${record.riskScore ?? 0}%` }}>
              <div><strong>{record.riskScore == null ? '—' : record.riskScore}</strong><span>/ 100</span></div>
            </div>
            <div><h2>Overall risk score</h2><p>{record.assessment || 'Risk assessment is not available.'}</p></div>
          </article>
          <article className="report-meta-card">
            <span>Processing status</span><strong>{record.processingStatus || 'Unknown'}</strong>
            <span>Gemini extraction</span><strong>{record.geminiStatus || 'Not recorded'}</strong>
            <span>OCR confidence</span><strong>{record.ocrConfidence == null ? 'Not available' : `${record.ocrConfidence}%`}</strong>
            <span>Analysis phases</span><strong>{record.phase1Status || '—'} · {record.phase2Status || '—'} · {record.phase3Status || '—'}</strong>
          </article>
        </section>

        <section className="report-main-grid">
          <article className="report-panel report-document-panel">
            <div className="report-panel-heading"><div><span>01</span><h2>Original certificate</h2></div><small>Uploaded file · Read-only preview</small></div>
            <div className="report-document-view">
              {previewUrl && (isPdf
                ? <iframe src={previewUrl} title="Original certificate preview" />
                : <img src={previewUrl} alt="Original uploaded certificate" />)}
            </div>
          </article>
          <article className="report-panel report-findings-panel">
            <div className="report-panel-heading"><div><span>02</span><h2>Analysis findings</h2></div><small>{findings.length} indicator(s)</small></div>
            {findings.length === 0
              ? <div className="report-empty"><strong>No supported anomaly was detected.</strong><p>This does not prove that the certificate is authentic. Review the coverage and limitations below.</p></div>
              : <div className="report-findings-list">{findings.map((finding, index) => (
                <article className="report-finding" key={finding.id || index}>
                  <div><strong>{finding.title || finding}</strong><span className={`finding-severity finding-severity--${String(finding.severity || 'info').toLowerCase()}`}>{finding.severity || 'Info'}</span></div>
                  <p>{finding.description || 'See evidence details.'}</p>
                  {finding.evidence && <pre>{pretty(finding.evidence)}</pre>}
                  <small>Confidence: {finding.confidence || 'Not specified'} · Risk contribution: {finding.riskContribution ?? 0}</small>
                </article>
              ))}</div>}
          </article>
        </section>

        <section className="report-panel">
          <div className="report-panel-heading"><div><span>03</span><h2>Extracted certificate information</h2></div><span className="report-source-tag">Gemini AI + OCR</span></div>
          <div className="report-fields">
            {FIELD_LABELS.map(([key, label]) => (
              <div className="report-field" key={key}><span>{label}</span><strong>{pretty(record[key] ?? extracted[key] ?? extracted[key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)])}</strong></div>
            ))}
          </div>
          {record.otherDetails?.length > 0 && <div className="report-other-details"><h3>Other extracted details</h3><ul>{record.otherDetails.map((item, i) => <li key={i}>{pretty(item)}</li>)}</ul></div>}
          <details className="report-raw-details"><summary>View complete Gemini structured response</summary><pre>{pretty(extracted)}</pre></details>
          <details className="report-raw-details"><summary>View original OCR text</summary><pre>{record.extractedText || 'No OCR text was saved.'}</pre></details>
        </section>

        <section className="report-panel">
          <div className="report-panel-heading"><div><span>04</span><h2>Document forensic analysis</h2></div></div>
          <div className="report-coverage-grid">
            {Object.entries(forensic.analysisCoverage || {}).map(([key, value]) => <div className="report-coverage-item" key={key}><span>{key.replaceAll(/([A-Z])/g, ' $1').replaceAll('_', ' ')}</span><strong>{String(value).replaceAll('_', ' ')}</strong></div>)}
          </div>
          <details className="report-raw-details"><summary>View typography and PDF structure data</summary><pre>{pretty({ typography: forensic.typography, pdfStructure: forensic.pdfStructure, imageAnalysis: forensic.imageAnalysis })}</pre></details>
          {forensic.limitations?.length > 0 && <div className="report-limitations"><h3>Analysis limitations</h3><ul>{forensic.limitations.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
        </section>
        <footer className="report-disclaimer">CertiCheck provides document-risk indicators for review. A risk score is not a probability of fraud, and automated analysis cannot independently establish certificate authenticity.</footer>
      </main>
    </DashboardLayout>
  )
}
