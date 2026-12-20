import { useEffect, useState } from 'react'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  deleteUser,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import GoogleLogo from '../components/GoogleLogo.jsx'
import { EyeIcon, EyeOffIcon, InfoIcon, LockIcon, MailIcon } from '../components/Icons.jsx'
import { auth } from '../firebase/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getFirebaseAuthErrorMessage } from '../utils/authErrors.js'
import { hasAuthProvider } from '../utils/authProviders.js'
import { clearProfileReminderForLogin } from '../utils/profileReminder.js'
import './LoginPage.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionMethod, setSubmissionMethod] = useState('')
  const [formError, setFormError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const { setAuthFlow } = useAuth()

  useEffect(() => {
    const previous = document.title
    document.title = 'Sign in | CertiCheck'
    const registration = new URLSearchParams(window.location.search).get('registration')
    if (registration === 'success')
      setStatusMessage('Account created successfully! Please sign in to continue.')
    else if (registration === 'already-exists')
      setStatusMessage('This Google account already has a CertiCheck account. Please sign in.')
    else if (registration === 'profile-warning')
      setStatusMessage(
        'Your account was created, but your display name could not be saved. Please sign in to continue.'
      )
    return () => {
      document.title = previous
    }
  }, [])

  const validate = () => {
    const next = {}
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Enter your password.'
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    const next = validate()
    setErrors(next)
    setFormError('')
    setStatusMessage('')
    if (Object.keys(next).length > 0) return

    setIsSubmitting(true)
    setSubmissionMethod('email')
    setAuthFlow('login')
    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      if (!hasAuthProvider(credential.user, 'password')) {
        await signOut(auth)
        setAuthFlow('')
        setFormError(
          'This account does not have Email/Password sign-in enabled. If you registered with Google, choose Google Sign In.'
        )
        return
      }
      clearProfileReminderForLogin(credential.user)
      setAuthFlow('')
      window.location.replace('/dashboard')
    } catch (error) {
      setAuthFlow('')
      setFormError(getFirebaseAuthErrorMessage(error))
    } finally {
      setIsSubmitting(false)
      setSubmissionMethod('')
    }
  }

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return

    setErrors({})
    setFormError('')
    setStatusMessage('')
    setIsSubmitting(true)
    setSubmissionMethod('google')
    setAuthFlow('login')

    try {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
      const googleProvider = new GoogleAuthProvider()
      googleProvider.setCustomParameters({ prompt: 'select_account' })
      const result = await signInWithPopup(auth, googleProvider)
      const additionalInfo = getAdditionalUserInfo(result)

      if (additionalInfo?.isNewUser === true) {
        let deletionFailed = false
        try {
          await deleteUser(result.user)
        } catch {
          deletionFailed = true
        }

        try {
          await signOut(auth)
        } catch {
          setFormError(
            'No account found with this Google account. We could not finish signing you out; please close this page and try again.'
          )
          return
        }

        setAuthFlow('')
        setFormError(
          deletionFailed
            ? 'No account found with this Google account. Firebase could not remove the temporary account; please contact the CertiCheck administrator.'
            : 'No account found with this Google account. Please sign up first.'
        )
        return
      }

      if (!additionalInfo || !hasAuthProvider(result.user, 'google.com')) {
        await signOut(auth)
        setAuthFlow('')
        setFormError(
          'We could not verify an existing Google sign-in for this account. Please use your original sign-in method.'
        )
        return
      }

      clearProfileReminderForLogin(result.user)
      setAuthFlow('')
      window.location.replace('/dashboard')
    } catch (error) {
      if (auth.currentUser) {
        try {
          await signOut(auth)
        } catch {
          setFormError('We could not complete sign-in or sign you out. Please try again.')
          return
        }
      }
      setAuthFlow('')
      setFormError(getFirebaseAuthErrorMessage(error))
    } finally {
      setIsSubmitting(false)
      setSubmissionMethod('')
    }
  }

  const PasswordIcon = showPassword ? EyeOffIcon : EyeIcon

  return (
    <AuthLayout>
      <div className="lf-head">
        <h1>Welcome back</h1>
        <p>Sign in to continue screening and analyzing certificates.</p>
      </div>

      <form className="lf-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="Enter your email address"
          icon={MailIcon}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />

        <FormField
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          label="Password"
          placeholder="Enter your password"
          icon={LockIcon}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          required
          action={
            <button
              type="button"
              className="lf-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              <PasswordIcon size={18} />
            </button>
          }
        />

        <div className="lf-row">
          <label className="lf-check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <a href="/forgot-password" className="lf-link">
            Forgot password?
          </a>
        </div>

        {formError && (
          <p className="lf-note" role="alert">
            <InfoIcon size={16} />
            <span>{formError}</span>
          </p>
        )}

        {statusMessage && (
          <p className="lf-note" role="status">
            <InfoIcon size={16} />
            <span>{statusMessage}</span>
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary lf-submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {submissionMethod === 'email' ? 'Signing in...' : 'Sign In'}
        </button>

        <div className="lf-divider" role="separator" aria-label="or">
          <span>or</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary lf-google"
          onClick={handleGoogleSignIn}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          <GoogleLogo />
          {submissionMethod === 'google' ? 'Please wait...' : 'Sign in with Google'}
        </button>
      </form>

      <p className="lf-switch">
        Don&apos;t have an account?{' '}
        <a href="/signup" target="_blank" rel="noopener noreferrer" className="lf-link">
          Sign Up
        </a>
      </p>
    </AuthLayout>
  )
}
