import { useMemo, useState } from 'react'
import { EyeIcon, TrashIcon } from './Icons.jsx'

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function statusLabel(value) {
  if (!value || value === 'NOT_SCREENED') return 'Not screened'
  return String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function riskTone(score) {
  if (!Number.isFinite(Number(score))) return 'neutral'
  if (Number(score) >= 75) return 'critical'
  if (Number(score) >= 50) return 'high'
  if (Number(score) >= 20) return 'moderate'
  return 'low'
}

export default function CertificateTable({ certificates, onView, onDelete, onRefresh, refreshing = false, compact = false }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: 'uploadedAt', direction: 'desc' })
  const [page, setPage] = useState(1)
  const pageSize = compact ? 5 : 10

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const rows = certificates.filter((certificate) => {
      if (!needle) return true
      return [certificate.id, certificate.certificateId, certificate.certificateName,
        certificate.courseName, certificate.originalFilename, certificate.studentName]
        .some((value) => String(value || '').toLowerCase().includes(needle))
    })
    return [...rows].sort((a, b) => {
      const left = a[sort.key] ?? ''
      const right = b[sort.key] ?? ''
      const comparison = sort.key === 'riskScore'
        ? ((left === '' ? -1 : Number(left)) - (right === '' ? -1 : Number(right)))
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: 'base' })
      return sort.direction === 'asc' ? comparison : -comparison
    })
  }, [certificates, query, sort])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)

  function changeSort(key) {
    setSort((current) => current.key === key
      ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: 'asc' })
    setPage(1)
  }

  function exportCsv() {
    const columns = [
      ['Certificate ID', (item) => item.certificateId || item.id],
      ['Student name', (item) => item.studentName],
      ['Course', (item) => item.courseName || item.certificateName],
      ['File', (item) => item.originalFilename],
      ['Status', (item) => statusLabel(item.screeningStatus)],
      ['Risk score', (item) => item.riskScore],
      ['Risk level', (item) => item.riskLevel],
      ['Uploaded', (item) => formatDate(item.uploadedAt)],
    ]
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [columns.map(([label]) => escape(label)).join(','),
      ...filtered.map((item) => columns.map(([, getValue]) => escape(getValue(item))).join(','))].join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'certicheck-nptel-results.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const heading = (label, key) => (
    <button type="button" className="certificate-sort" onClick={() => changeSort(key)}>
      {label}<span aria-hidden="true">{sort.key === key ? (sort.direction === 'asc' ? ' ↑' : ' ↓') : ' ↕'}</span>
    </button>
  )

  return (
    <section className="submission-list" aria-label="NPTEL certificate submissions">
      <div className="submission-toolbar">
        <div className="submission-count"><strong>Submissions ({filtered.length})</strong><span>NPTEL certificate screening results</span></div>
        <div className="submission-tools">
          <button type="button" className="submission-tool submission-refresh" onClick={onRefresh} disabled={!onRefresh || refreshing} title="Refresh submissions" aria-label="Refresh submissions">
            <span className={refreshing ? 'refresh-symbol is-refreshing' : 'refresh-symbol'}>↻</span>
          </button>
          <button type="button" className="submission-tool submission-export" onClick={exportCsv} disabled={filtered.length === 0} title="Export visible results as CSV" aria-label="Export results as CSV">⇩ CSV</button>
          <label className="submission-search">
            <span className="sr-only">Search by certificate ID or name</span>
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search by Certificate ID" />
          </label>
        </div>
      </div>

      <div className="certificate-table-wrap submission-table-wrap">
        <table className={`certificate-table submission-table ${compact ? 'certificate-table--compact' : ''}`}>
          <thead><tr>
            <th scope="col">{heading('Student / Certificate', 'studentName')}</th>
            <th scope="col">{heading('Course', 'courseName')}</th>
            <th scope="col">File</th>
            <th scope="col">{heading('Status', 'screeningStatus')}</th>
            <th scope="col">{heading('Risk score', 'riskScore')}</th>
            <th scope="col">{heading('Certificate ID', 'certificateId')}</th>
            <th scope="col">{heading('Submitted', 'uploadedAt')}</th>
            <th scope="col">Actions</th>
          </tr></thead>
          <tbody>
            {visible.map((certificate) => (
              <tr key={certificate.id}>
                <td><span className="certificate-name">{certificate.studentName || certificate.certificateName || 'Certificate'}</span><small className="certificate-filename">{certificate.certificateName || certificate.originalFilename}</small></td>
                <td><span className="submission-course">{certificate.courseName || '—'}</span></td>
                <td><span className="submission-file">▧ {certificate.originalFilename || 'Document'}</span></td>
                <td><span className={`submission-status submission-status--${String(certificate.screeningStatus || 'pending').toLowerCase()}`}>{statusLabel(certificate.screeningStatus)}</span></td>
                <td><span className={`submission-score submission-score--${riskTone(certificate.riskScore)}`}>{certificate.riskScore == null ? '—' : `${certificate.riskScore}%`}</span></td>
                <td className="submission-id">{certificate.certificateId || certificate.id}</td>
                <td>{formatDate(certificate.uploadedAt)}</td>
                <td><div className="certificate-actions">
                  <button type="button" className="table-action" onClick={() => onView(certificate.id)} aria-label={`View ${certificate.certificateName} report`}><EyeIcon size={16} /><span>View</span></button>
                  {onDelete && <button type="button" className="table-action table-action--danger" onClick={() => onDelete(certificate)} aria-label={`Delete ${certificate.certificateName}`}><TrashIcon size={16} /></button>}
                </div></td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan="8" className="submission-empty">No matching certificates found.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="submission-pagination">
        <span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
        <div>
          <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>‹</button>
          <strong>{page}</strong>
          <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount}>›</button>
        </div>
      </div>
    </section>
  )
}
