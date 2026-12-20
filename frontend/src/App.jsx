import { useEffect } from 'react'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import Features from './components/Features.jsx'
import AuthLayout from './components/AuthLayout.jsx'
import AboutPage from './pages/AboutPage.jsx'
import CertificateUploadPage from './pages/CertificateUploadPage.jsx'
import CertificateVerificationPage from './pages/CertificateVerificationPage.jsx'
import CertificatesPage from './pages/CertificatesPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'
import TermsAndConditionsPage from './pages/TermsAndConditionsPage.jsx'
import { useAuth } from './context/AuthContext.jsx'

function LandingPage() {
  // When arriving from another page with a hash (e.g. /#features), scroll to that section.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView()
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
      </main>
    </>
  )
}

/*
 * Minimal path-based routing (no extra dependency):
 *   /about -> About page, /login -> Login page, /signup -> Sign Up page,
 *   /forgot-password -> password reset, /dashboard/* -> protected workspace,
 *   /terms-and-conditions -> Terms page, everything else -> landing page.
 * Vite's dev and preview servers already serve index.html for these paths.
 */
export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const { user, loading, error, authFlow } = useAuth()
  const authPages = ['/login', '/signup', '/forgot-password']
  const requiresAuth = path === '/dashboard' || path.startsWith('/dashboard/')

  if ((requiresAuth || authPages.includes(path)) && loading)
    return <AuthRouteStatus message="Checking your sign-in session..." />

  if ((requiresAuth || authPages.includes(path)) && error)
    return <AuthRouteStatus message={error} role="alert" />

  if (requiresAuth && !user)
    return <RouteRedirect to="/login" message="Redirecting to sign in..." />

  const registrationIsRunning = path === '/signup' && authFlow === 'signup'
  const loginIsRunning = path === '/login' && authFlow === 'login'
  if (user && authPages.includes(path) && !registrationIsRunning && !loginIsRunning)
    return <RouteRedirect to="/dashboard" message="You are already signed in. Opening your Dashboard..." />

  if (path === '/about') return <AboutPage />
  if (path === '/dashboard') return <DashboardPage user={user} />
  if (path === '/dashboard/upload') return <CertificateUploadPage user={user} />
  if (path.startsWith('/dashboard/verification/')) return <CertificateVerificationPage user={user} certificateId={path.split('/').pop()} />
  if (path === '/dashboard/certificates') return <CertificatesPage user={user} />
  if (path === '/dashboard/profile') return <ProfilePage user={user} />
  if (requiresAuth) return <RouteRedirect to="/dashboard" message="Opening your Dashboard..." />
  if (path === '/forgot-password') return <ForgotPasswordPage />
  if (path === '/login') return <LoginPage />
  if (path === '/signup') return <SignUpPage />
  if (path === '/terms-and-conditions') return <TermsAndConditionsPage />
  return <LandingPage />
}

function AuthRouteStatus({ message, role = 'status' }) {
  return (
    <AuthLayout>
      <p className="lf-note" role={role}>
        <span>{message}</span>
      </p>
    </AuthLayout>
  )
}

function RouteRedirect({ to, message }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])

  return <AuthRouteStatus message={message} />
}
