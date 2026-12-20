import { useEffect, useState } from 'react'
import { getCertificates, getDashboardSummary } from '../api/certificates.js'
import CertificateTable from '../components/CertificateTable.jsx'
import DashboardLayout from '../components/DashboardLayout.jsx'
import {
  AlertIcon,
  ArrowRightIcon,
  ClockIcon,
  FileTextIcon,
  ShieldCheckIcon,
  UploadIcon,
} from '../components/Icons.jsx'
import './DashboardPage.css'

const METRICS = [
  { key: 'totalCertificatesUploaded', label: 'Total certificates', note: 'Files stored in your account', Icon: FileTextIcon },
  { key: 'screenedCertificates', label: 'Screened', note: 'Completed analysis', Icon: ShieldCheckIcon },
  { key: 'highRiskCertificates', label: 'High / critical risk', note: 'Requires review', Icon: AlertIcon },
  { key: 'pendingScreenings', label: 'Pending screenings', note: 'Awaiting screening', Icon: ClockIcon },
]

export default function DashboardPage({ user }) {
  const [summary, setSummary] = useState(null)
  const [certificates, setCertificates] = useState([])
  const [summaryError, setSummaryError] = useState('')
  const [certificatesError, setCertificatesError] = useState('')
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setSummaryError('')
    setCertificatesError('')
    Promise.all([
      getDashboardSummary(user).then(
        (value) => { if (active) setSummary(value) },
        (error) => { if (active) setSummaryError(error.message || 'Dashboard summary could not be loaded.') }
      ),
      getCertificates(user).then(
        (value) => { if (active) setCertificates(value) },
        (error) => { if (active) setCertificatesError(error.message || 'Certificates could not be loaded.') }
      ),
    ]).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [user, refresh])

  return (
    <DashboardLayout user={user} activePath="/dashboard" title="Dashboard">
      <section className="dashboard-welcome">
        <div>
          <span className="section-eyebrow">Your certificate workspace</span>
          <h2>Welcome back, {user.displayName?.trim() || 'there'}</h2>
          <p>Screen NPTEL certificates and review their document-risk reports.</p>
        </div>
        <a className="btn btn-primary" href="/dashboard/upload">
          <UploadIcon size={18} />
          Upload certificate
        </a>
      </section>

      <section aria-label="Certificate summary">
        <div className="section-heading">
          <div>
            <h2>Overview</h2>
            <p>Your account activity, updated from stored records.</p>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => setRefresh((value) => value + 1)}
            disabled={loading}
          >
            {loading ? 'Updating…' : 'Refresh'}
          </button>
        </div>
        {summaryError && <p className="workspace-alert" role="alert">{summaryError}</p>}
        <div className="metric-grid">
          {METRICS.map(({ key, label, note, Icon }) => (
            <article className="metric-card" key={key}>
              <span className="metric-icon"><Icon size={20} /></span>
              <p>{label}</p>
              <strong>{summary ? summary[key] : '—'}</strong>
              <small>{note}</small>
            </article>
          ))}
        </div>
        <p className="screening-disclaimer">
          Risk indicators support review and do not independently prove whether a certificate is genuine.
        </p>
      </section>

      <section className="dashboard-recent" aria-labelledby="recent-certificates-title">
        <div className="section-heading">
          <div>
            <h2 id="recent-certificates-title">Recent certificates</h2>
            <p>Your latest uploaded files.</p>
          </div>
          <a className="text-link" href="/dashboard/certificates">
            View all <ArrowRightIcon size={16} />
          </a>
        </div>

        {certificatesError && <p className="workspace-alert" role="alert">{certificatesError}</p>}
        {loading && <div className="empty-panel" role="status">Loading your certificates…</div>}
        {!loading && !certificatesError && certificates.length === 0 && (
          <div className="empty-panel">
            <span className="empty-panel-icon"><FileTextIcon size={22} /></span>
            <h3>No certificates yet</h3>
            <p>Upload a PDF or image to start building your certificate library.</p>
            <a className="btn btn-secondary" href="/dashboard/upload">Upload your first certificate</a>
          </div>
        )}
        {!loading && !certificatesError && certificates.length > 0 && (
          <CertificateTable
            certificates={certificates.slice(0, 5)}
            compact
            refreshing={loading}
            onRefresh={() => setRefresh((value) => value + 1)}
            onView={(id) => window.location.assign(`/dashboard/verification/${id}`)}
          />
        )}
      </section>


    </DashboardLayout>
  )
}
