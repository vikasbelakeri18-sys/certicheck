import { useMemo, useRef, useState } from 'react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { API_BASE_URL } from '../api/users.js'
import { FileTextIcon, InfoIcon, TrashIcon, UploadIcon } from '../components/Icons.jsx'
import './DashboardPage.css'

const MAX_FILES = 10
const MAX_FILE_SIZE = 10 * 1024 * 1024
const ACCEPTED = /\.(pdf|png|jpe?g)$/i

function resultStatus(result) {
  if (result.processingStatus === 'FAILED') return 'Analysis Failed'
  if (result.tamperingStatus === 'SUSPECTED') return 'Suspected'
  if (result.tamperingStatus === 'REVIEW_REQUIRED') return 'Review Required'
  return result.tamperingStatus === 'NOT_DETECTED' ? 'Not detected' : 'Review Required'
}

const PHASES = [
  { key: 'PHASE_1_TEXT_EXTRACTION', label: 'TEXT EXTRACTION', items: ['PDF Text Extraction', 'Tesseract OCR', 'Gemini AI Information Extraction'] },
  { key: 'PHASE_2_DOCUMENT_ANALYSIS', label: 'DOCUMENT ANALYSIS', items: ['Document Forensics', 'Tampering Detection', 'Metadata and Image Analysis'] },
  { key: 'PHASE_3_RISK_ASSESSMENT', label: 'RISK ASSESSMENT', items: ['Combine extraction and forensic evidence', 'Calculate explainable risk score', 'Generate final analysis report'] },
]

function phaseStatus(progress, phaseIndex) {
  if (!progress) return 'Waiting'
  if (progress.status === 'COMPLETED') return 'Completed'
  const activeIndex = PHASES.findIndex((phase) => phase.key === progress.activePhase)
  if (phaseIndex < activeIndex) return 'Completed'
  if (phaseIndex === activeIndex) return 'In Progress'
  return 'Waiting'
}

export default function CertificateUploadPage({ user }) {
  const organization = 'NPTEL'
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [batch, setBatch] = useState(null)
  const [progressOpen, setProgressOpen] = useState(false)
  const [progressData, setProgressData] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [resultsSearch, setResultsSearch] = useState('')
  const [resultsSort, setResultsSort] = useState({ key: 'studentName', direction: 'asc' })
  const inputRef = useRef(null)

  function addFiles(list) {
    setError('')
    const incoming = Array.from(list || [])
    const valid = []
    for (const file of incoming) {
      if (!ACCEPTED.test(file.name)) {
        setError(`${file.name}: only PDF, PNG and JPG files are accepted.`)
        continue
      }
      if (!file.size || file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: file must be between 1 byte and 10 MB.`)
        continue
      }
      const duplicate = files.some((item) =>
        item.name === file.name && item.size === file.size && item.lastModified === file.lastModified
      ) || valid.some((item) =>
        item.name === file.name && item.size === file.size && item.lastModified === file.lastModified
      )
      if (duplicate) {
        setError(`${file.name}: duplicate files are not allowed in the same batch.`)
        continue
      }
      valid.push(file)
    }
    if (files.length + valid.length > MAX_FILES) {
      setError('A batch can contain at most 10 certificates.')
    }
    setFiles((current) => [...current, ...valid].slice(0, MAX_FILES))
  }

  async function verify(event) {
    event.preventDefault()
    if (!files.length || busy) return
    setBusy(true)
    setError('')
    setBatch(null)
    setProgressOpen(true)
    setProgressData({
      overallProgress: 0,
      activePhase: 'PHASE_1_TEXT_EXTRACTION',
      status: 'PROCESSING',
      totalUploaded: files.length,
      completedCount: 0,
      failedCount: 0,
      certificateProgress: files.map((file) => ({
        fileName: file.name,
        currentPhase: 'PHASE_1_TEXT_EXTRACTION',
        phase1Status: 'WAITING',
        phase2Status: 'WAITING',
        phase3Status: 'WAITING',
      })),
    })
    try {
      const token = await user.getIdToken()
      const body = new FormData()
      body.append('organization', organization)
      files.forEach((file) => body.append('files', file))
      const response = await fetch(`${API_BASE_URL}/api/screening/batches`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || `Verification request failed (${response.status})`)
      const poll = async () => {
        for (let attempt = 0; attempt < 600; attempt += 1) {
          const progressResponse = await fetch(`${API_BASE_URL}/api/screening/batches/${data.batchId}/progress`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const progress = await progressResponse.json()
          if (!progressResponse.ok) throw new Error(progress.message || 'Batch progress could not be loaded.')
          setProgressData(progress)
          if (progress.status === 'COMPLETED') {
            setBatch(progress)
            setBusy(false)
            return
          }
          await new Promise((resolve) => window.setTimeout(resolve, 700))
        }
        throw new Error('Batch progress timed out. You can close the dialog and reopen progress later.')
      }
      await poll()
    } catch (requestError) {
      setError(requestError.message || 'Could not verify this batch.')
      setBusy(false)
    }
  }

  function openDetail(result) { window.location.assign(`/dashboard/verification/${result.id}`) }


  async function downloadExcel() {
    if (!batch) return
    const token = await user.getIdToken()
    const response = await fetch(`${API_BASE_URL}/api/screening/batches/${batch.batchId}/export`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      setError(body.message || 'Excel export failed.')
      return
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `certicheck-${batch.batchId}.xlsx`
    link.click()
    URL.revokeObjectURL(url)
  }

  const summary = batch?.summary || {}
  const visibleResults = useMemo(() => {
    const needle = resultsSearch.trim().toLowerCase()
    const rows = (batch?.results || []).filter((result) => [result.studentName, result.courseId, result.certificateId, result.courseName, result.fileName, result.originalFilename, result.id]
      .some((value) => String(value || '').toLowerCase().includes(needle)))
    return [...rows].sort((a, b) => {
      const left = a[resultsSort.key] ?? ''
      const right = b[resultsSort.key] ?? ''
      const comparison = resultsSort.key === 'riskScore' ? Number(left || 0) - Number(right || 0) : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: 'base' })
      return resultsSort.direction === 'asc' ? comparison : -comparison
    })
  }, [batch, resultsSearch, resultsSort])
  function sortResults(key) { setResultsSort((current) => current.key === key ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { key, direction: 'asc' }) }
  const sortHeading = (label, key) => <button type="button" className="certificate-sort" onClick={() => sortResults(key)}>{label}<span>{resultsSort.key === key ? (resultsSort.direction === 'asc' ? ' ↑' : ' ↓') : ' ↕'}</span></button>

  return (
    <DashboardLayout user={user} activePath="/dashboard/upload" title="Verify certificates">
      <div className="page-intro">
        <span className="section-eyebrow">Batch certificate screening</span>
        <h2>Upload certificates</h2>
        <p>Upload up to 10 NPTEL certificates for OCR, Gemini extraction, document forensics and combined risk assessment.</p>
      </div>
      <form className="upload-card" onSubmit={verify}>
        <div className="upload-fixed-organization"><span className="section-eyebrow">Supported certificate issuer</span><strong>NPTEL</strong><span>Only NPTEL certificates are accepted.</span></div>
        <div
          className={`upload-dropzone${dragActive ? ' upload-dropzone--active' : ''}`}
          onDragEnter={(event) => { event.preventDefault(); setDragActive(true) }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => { event.preventDefault(); setDragActive(false) }}
          onDrop={(event) => {
            event.preventDefault()
            setDragActive(false)
            addFiles(event.dataTransfer.files)
          }}
        >
          <input
            ref={inputRef}
            id="certificate-files"
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            className="upload-file-input"
            onChange={(event) => { addFiles(event.target.files); event.target.value = '' }}
          />
          <span className="upload-drop-icon"><UploadIcon size={24} /></span>
          <h3>Drag and drop certificates</h3>
          <p>PDF, PNG, JPG or JPEG · Up to 10 files · 10 MB per file</p>
          <label className="btn btn-secondary upload-browse" htmlFor="certificate-files">Browse files</label>
        </div>
        {files.length > 0 && <div>
          {files.map((file, index) => <div className="selected-file" key={`${file.name}-${file.size}-${file.lastModified}`}>
            <span className="selected-file-icon"><FileTextIcon size={20} /></span>
            <span className="selected-file-copy">
              <strong>{file.name}</strong>
              <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove ${file.name}`}
              onClick={() => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}
              disabled={busy}
            >
              <TrashIcon size={18} />
            </button>
          </div>)}
        </div>}

        {error && <p className="workspace-alert" role="alert"><InfoIcon size={17} /><span>{error}</span></p>}
        <div className="upload-submit-row">
          <p>{files.length}/10 files selected.</p>
          <button className="btn btn-primary" type="submit" disabled={!files.length || busy}>
            {busy ? 'Verifying…' : 'Verify Certificates'}
          </button>
        </div>
      </form>

      {batch && <section className="dashboard-recent screening-results">
        <div className="submission-toolbar">
          <div className="submission-count"><strong>Submissions ({visibleResults.length})</strong><span>NPTEL · Batch {batch.batchId}</span></div>
          <div className="submission-tools">
            <button type="button" className="submission-tool" onClick={() => setResultsSearch('')} title="Reset search" aria-label="Reset search">↻</button>
            <button type="button" className="submission-tool submission-export" onClick={downloadExcel}>⇩ Download Excel</button>
            <label className="submission-search"><span className="sr-only">Search by certificate ID</span><input value={resultsSearch} onChange={(event) => setResultsSearch(event.target.value)} placeholder="Search by Certificate ID" /></label>
          </div>
        </div>

        <div className="certificate-table-wrap submission-table-wrap">
          <table className="certificate-table submission-table screening-results-table">
            <thead><tr>
              <th>{sortHeading('Student / Certificate', 'studentName')}</th>
              <th>{sortHeading('Course', 'courseName')}</th>
              <th>File</th>
              <th>Obtained marks</th>
              <th>{sortHeading('Risk score', 'riskScore')}</th>
              <th>Risk status</th>
              <th>{sortHeading('Certificate ID', 'certificateId')}</th>
              <th>Actions</th>
            </tr></thead>
            <tbody>
              {visibleResults.map((result, index) => <tr key={result.id || index}>
                <td><span className="certificate-name">{result.studentName || 'Not available'}</span><small className="certificate-filename">{result.courseName || 'NPTEL certificate'}</small></td>
                <td><span className="submission-course">{result.courseName || 'Not available'}</span></td>
                <td><span className="submission-file">▧ {result.fileName || result.originalFilename || 'Certificate file'}</span></td>
                <td>{result.gradeOrScore || '—'}</td>
                <td><span className={`submission-score submission-score--${Number(result.riskScore) >= 75 ? 'critical' : Number(result.riskScore) >= 50 ? 'high' : Number(result.riskScore) >= 20 ? 'moderate' : result.riskScore == null ? 'neutral' : 'low'}`}>{result.riskScore == null ? '—' : `${result.riskScore}/100`}</span></td>
                <td><span className={`risk-pill risk-pill--${(result.riskLevel || 'incomplete').toLowerCase()}`}>{result.riskLevel || 'Incomplete'}</span></td>
                <td className="submission-id">{result.certificateId || result.courseId || result.id || '—'}</td>
                <td><button type="button" className="table-action" onClick={() => openDetail(result)}>View</button></td>
              </tr>)}
              {visibleResults.length === 0 && <tr><td colSpan="8" className="submission-empty">No matching submissions found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>}

      {progressOpen && <div className="dialog-backdrop" role="presentation">
        <section className="certificate-dialog screening-progress-dialog" role="dialog" aria-modal="true" aria-label="Certificate verification progress">
          <div className="certificate-dialog-head">
            <div><span className="section-eyebrow">Bulk screening</span><h2>{progressData?.status === 'COMPLETED' ? 'Verification Complete' : 'Certificate Verification in Progress'}</h2></div>
            <button type="button" className="icon-button" aria-label="Close progress" onClick={() => setProgressOpen(false)}>×</button>
          </div>
          <div className="screening-loader-wrap" aria-live="polite"><span className="screening-loader" aria-hidden="true" /><p>{progressData?.status === 'COMPLETED' ? 'Analysis complete' : 'Analyzing certificate evidence…'}</p></div>
          <div className="screening-progress-summary">
            <p><strong>Organization:</strong> NPTEL</p>
            <p><strong>Total uploaded:</strong> {progressData?.totalUploaded ?? files.length}</p>
            <p><strong>Overall progress:</strong> {progressData?.overallProgress ?? 0}%</p>
            <p><strong>Completed:</strong> {progressData?.completedCount ?? 0} · <strong>Failed:</strong> {progressData?.failedCount ?? 0}</p>
          </div>
          <progress className="screening-overall-progress" max="100" value={progressData?.overallProgress ?? 0} />
          <p className="screening-active-phase"><strong>Current phase:</strong> {PHASES.find((phase) => phase.key === progressData?.activePhase)?.label || 'Finalizing'}</p>
          <div className="screening-phase-stepper">
            {PHASES.map((phase, index) => {
              const status=phaseStatus(progressData,index)
              return (
                <article className={`screening-phase-card screening-phase-card--${status.toLowerCase().replaceAll(' ','-')}`} key={phase.key}>
                  <div className="screening-phase-title"><span>{index + 1}</span><strong>{phase.label}</strong></div>
                  <p>{status}</p>
                  <ul>{phase.items.map((item)=><li key={item}>{item}</li>)}</ul>
                </article>
              )
            })}
          </div>
          <div className="screening-progress-list">
            {(progressData?.certificateProgress || []).map((item, index) => (
              <article key={`${item.fileName}-${index}`} className="screening-progress-item">
                <div><strong>{item.fileName}</strong><span>{item.processingStatus || item.status || 'Processing'}</span></div>
                <p>{item.currentPhase ? item.currentPhase.replaceAll('_',' ') : item.stage}</p>
                {item.phase1Status && <small>Phase 1: {item.phase1Status} · Phase 2: {item.phase2Status} · Phase 3: {item.phase3Status}</small>}
                {item.errorMessage && <small>{item.errorMessage}</small>}
              </article>
            ))}
          </div>
          {progressData?.status === 'COMPLETED' && (
            <div className="screening-completion">
              <button type="button" className="btn btn-primary" onClick={() => { setProgressOpen(false); setBatch(progressData) }}>View Screening Results</button>
            </div>
          )}
        </section>
      </div>}

    </DashboardLayout>
  )
}
