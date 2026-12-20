import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { Logo } from './Navbar.jsx'
import {
  CloseIcon,
  FileTextIcon,
  InfoIcon,
  LogOutIcon,
  MenuIcon,
  ShieldCheckIcon,
  UploadIcon,
  UserIcon,
} from './Icons.jsx'
import { auth } from '../firebase/firebase.js'
import { getUserProfile } from '../api/users.js'
import {
  hasHandledProfileReminder,
  markProfileReminderHandled,
} from '../utils/profileReminder.js'
import '../pages/DashboardPage.css'

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', Icon: ShieldCheckIcon },
  { label: 'Upload Certificate', href: '/dashboard/upload', Icon: UploadIcon },
  { label: 'My Certificates', href: '/dashboard/certificates', Icon: FileTextIcon },
  { label: 'Profile', href: '/dashboard/profile', Icon: UserIcon },
]

function initialsFor(user) {
  const source = user.displayName || user.email || ''
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'U'
}

export default function DashboardLayout({ user, activePath, title, children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [profileError, setProfileError] = useState('')
  const [profileReminderVisible, setProfileReminderVisible] = useState(false)
  const initials = initialsFor(user)

  useEffect(() => {
    let active = true
    setProfileError('')
    setProfileReminderVisible(false)
    getUserProfile(user)
      .then((profile) => {
        if (!active) return
        const missingName = !profile.fullName?.trim()
        const missingPhone = !profile.phoneNumber?.trim()
        if ((missingName || missingPhone) && !hasHandledProfileReminder(user)) {
          markProfileReminderHandled(user)
          setProfileReminderVisible(true)
        }
      })
      .catch((requestError) => {
        if (active) {
          setProfileError(requestError.message || 'Profile details could not be checked.')
        }
      })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    const handleProfileUpdated = (event) => {
      const profile = event.detail
      if (profile?.firebaseUid !== user.uid) return
      if (profile.fullName?.trim() && profile.phoneNumber?.trim()) {
        setProfileReminderVisible(false)
      }
    }
    window.addEventListener('certicheck:profile-updated', handleProfileUpdated)
    return () => window.removeEventListener('certicheck:profile-updated', handleProfileUpdated)
  }, [user.uid])

  const handleSignOut = async () => {
    if (isSigningOut) return
    setIsSigningOut(true)
    setError('')
    try {
      await signOut(auth)
      window.location.replace('/login')
    } catch {
      setError('We could not sign you out. Please try again.')
      setIsSigningOut(false)
    }
  }

  return (
    <div className="workspace">
      {menuOpen && (
        <button
          type="button"
          className="workspace-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`workspace-sidebar ${menuOpen ? 'workspace-sidebar--open' : ''}`}>
        <div className="workspace-brand">
          <Logo href="/dashboard" />
          <button
            type="button"
            className="workspace-close"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <p className="workspace-nav-label">Workspace</p>
        <nav className="workspace-nav" aria-label="Dashboard">
          {NAV_ITEMS.map(({ label, href, Icon }) => (
            <a
              key={href}
              href={href}
              className={`workspace-nav-link ${activePath === href ? 'is-active' : ''}`}
              aria-current={activePath === href ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <div className="workspace-sidebar-bottom">
          <div className="workspace-account">
            {user.photoURL ? (
              <img src={user.photoURL} alt="" className="workspace-avatar" referrerPolicy="no-referrer" />
            ) : (
              <span className="workspace-avatar workspace-avatar--initials">{initials}</span>
            )}
            <span className="workspace-account-copy">
              <strong>{user.displayName || 'CertiCheck user'}</strong>
              <small>{user.email || 'Account'}</small>
            </span>
          </div>
          <button
            type="button"
            className="workspace-signout"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            <LogOutIcon size={18} />
            {isSigningOut ? 'Signing out…' : 'Log out'}
          </button>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <button
            type="button"
            className="workspace-menu"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon size={21} /> : <MenuIcon size={21} />}
          </button>
          <div className="workspace-heading">
            <span>CertiCheck workspace</span>
            <h1>{title}</h1>
          </div>
          <div className="workspace-top-user">
            {user.photoURL ? (
              <img src={user.photoURL} alt="" className="workspace-avatar" referrerPolicy="no-referrer" />
            ) : (
              <span className="workspace-avatar workspace-avatar--initials">{initials}</span>
            )}
            <span>{user.displayName || user.email || 'Account'}</span>
          </div>
        </header>

        <main className="workspace-content">
          {error && (
            <p className="workspace-alert" role="alert">
              <InfoIcon size={17} />
              <span>{error}</span>
            </p>
          )}
          {profileError && (
            <p className="workspace-alert" role="alert">
              <InfoIcon size={17} />
              <span>{profileError}</span>
            </p>
          )}
          {profileReminderVisible && (
            <section className="profile-reminder" aria-labelledby="profile-reminder-title" aria-live="polite">
              <div>
                <h2 id="profile-reminder-title">Complete your profile</h2>
                <p>Please add your missing profile information to keep your account details up to date.</p>
              </div>
              <div className="profile-reminder-actions">
                <a className="btn btn-primary" href="/dashboard/profile?edit=1">Complete Profile</a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    markProfileReminderHandled(user)
                    setProfileReminderVisible(false)
                  }}
                >
                  Remind Me Later
                </button>
              </div>
            </section>
          )}
          {children}
        </main>
      </div>
    </div>
  )
}
