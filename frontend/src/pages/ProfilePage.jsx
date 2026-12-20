import { useEffect, useState } from 'react'
import DashboardLayout from '../components/DashboardLayout.jsx'
import { InfoIcon, UserIcon } from '../components/Icons.jsx'
import { getUserProfile, updateUserProfile } from '../api/users.js'
import { formatDate } from '../components/CertificateTable.jsx'
import './DashboardPage.css'

export default function ProfilePage({ user }) {
  const [profile, setProfile] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getUserProfile(user)
      .then((result) => {
        if (!active) return
        setProfile(result)
        setFullName(result.fullName || '')
        setPhoneNumber(result.phoneNumber || '')
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Profile details could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, refresh])

  const handleSave = async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const updatedProfile = await updateUserProfile(user, {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
      })
      setProfile(updatedProfile)
      setFullName(updatedProfile.fullName || '')
      setPhoneNumber(updatedProfile.phoneNumber || '')
      setSuccess('Your profile was saved.')
      window.dispatchEvent(new CustomEvent('certicheck:profile-updated', { detail: updatedProfile }))
    } catch (requestError) {
      setError(requestError.message || 'Your profile could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const displayName = profile?.fullName || user.displayName || ''
  const initials = (displayName || user.email || 'U')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
  const profilePicture = profile?.profilePicture || user.photoURL

  return (
    <DashboardLayout user={user} activePath="/dashboard/profile" title="Profile">
      <div className="page-intro">
        <span className="section-eyebrow">Account information</span>
        <h2>Your profile</h2>
        <p>Update your name and phone number. Your email address is managed by your sign-in account.</p>
      </div>
      <section className="profile-card" aria-label="Profile details">
        <div className="profile-card-heading">
          {profilePicture ? (
            <img src={profilePicture} alt="" className="profile-avatar" referrerPolicy="no-referrer" />
          ) : (
            <span className="profile-avatar profile-avatar--initials">
              {initials || <UserIcon size={28} />}
            </span>
          )}
          <div>
            <h3>{displayName || 'Name not provided'}</h3>
            <p>{profile?.email || user.email || 'Email not provided'}</p>
          </div>
        </div>

        {loading && <p className="page-muted" role="status">Loading your profile…</p>}
        {error && (
          <p className="workspace-alert" role="alert">
            <InfoIcon size={17} />
            <span>{error}</span>
          </p>
        )}
        {success && <p className="workspace-success" role="status">{success}</p>}
        {!loading && !profile && (
          <div className="profile-load-error">
            {!error && <p className="page-muted">Profile details are not available.</p>}
            <button type="button" className="btn btn-secondary" onClick={() => setRefresh((value) => value + 1)}>
              Retry
            </button>
          </div>
        )}

        {profile && (
          <form className="profile-form" onSubmit={handleSave}>
            <label htmlFor="profile-full-name">
              Full name
              <input
                id="profile-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                maxLength={255}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </label>
            <label htmlFor="profile-email">
              Email address
              <input
                id="profile-email"
                name="email"
                type="email"
                autoComplete="email"
                value={profile.email || user.email || ''}
                readOnly
              />
            </label>
            <label htmlFor="profile-phone-number">
              Phone number
              <input
                id="profile-phone-number"
                name="phoneNumber"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={32}
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
              />
            </label>

            {profile.createdAt && (
              <dl className="profile-details profile-created-at">
                <div><dt>Account created</dt><dd>{formatDate(profile.createdAt)}</dd></div>
              </dl>
            )}

            <button type="submit" className="btn btn-primary profile-save" disabled={saving}>
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </form>
        )}
      </section>
    </DashboardLayout>
  )
}
