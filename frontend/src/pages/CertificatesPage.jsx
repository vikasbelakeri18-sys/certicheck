import { useEffect, useState } from 'react'
import { deleteCertificate, getCertificates } from '../api/certificates.js'
import CertificateTable from '../components/CertificateTable.jsx'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { FileTextIcon, InfoIcon, UploadIcon } from '../components/Icons.jsx'
import './DashboardPage.css'

export default function CertificatesPage({ user }) {
  const [certificates, setCertificates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getCertificates(user)
      .then((result) => { if (active) setCertificates(result) })
      .catch((requestError) => { if (active) setError(requestError.message || 'Certificates could not be loaded.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user, refresh])

  const handleDelete = async (certificate) => {
    if (deletingId !== null) return
    const confirmed = window.confirm(
      `Delete "${certificate.certificateName}" and its stored file? This cannot be undone.`
    )
    if (!confirmed) return
    setDeletingId(certificate.id)
    setError('')
    setMessage('')
    try {
      await deleteCertificate(user, certificate.id)
      setCertificates((current) => current.filter((entry) => entry.id !== certificate.id))
      setMessage('Certificate deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'The certificate could not be deleted.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <DashboardLayout user={user} activePath="/dashboard/certificates" title="My certificates">
      <div className="page-intro page-intro--with-action">
        <div>
          <span className="section-eyebrow">Your private library</span>
          <h2>My certificates</h2>
          <p>Review and manage files uploaded to your account.</p>
        </div>
        <a className="btn btn-primary" href="/dashboard/upload"><UploadIcon size={18} />Upload certificate</a>
      </div>

      {error && <p className="workspace-alert" role="alert"><InfoIcon size={17} /><span>{error}</span></p>}
      {message && <p className="workspace-success" role="status">{message}</p>}
      {loading && <div className="empty-panel" role="status">Loading your certificates…</div>}
      {!loading && !error && certificates.length === 0 && (
        <div className="empty-panel">
          <span className="empty-panel-icon"><FileTextIcon size={22} /></span>
          <h3>Your library is empty</h3>
          <p>Upload a PDF or image to see it here.</p>
          <a className="btn btn-primary" href="/dashboard/upload"><UploadIcon size={18} />Upload certificate</a>
        </div>
      )}
      {!loading && certificates.length > 0 && (
        <CertificateTable
          certificates={certificates}
          onView={(id) => window.location.assign(`/dashboard/verification/${id}`)}
          onDelete={handleDelete}
          onRefresh={() => setRefresh((value) => value + 1)}
          refreshing={loading}
        />
      )}
      {deletingId !== null && <p className="page-muted" role="status">Deleting certificate…</p>}


    </DashboardLayout>
  )
}
