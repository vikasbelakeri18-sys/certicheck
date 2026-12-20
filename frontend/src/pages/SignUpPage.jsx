import { useEffect, useState } from 'react'
import AuthLayout from '../components/AuthLayout.jsx'
import AuthVisual from '../components/AuthVisual.jsx'
import FormField from '../components/FormField.jsx'
import GoogleLogo from '../components/GoogleLogo.jsx'
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../firebase/firebase.js'
import { syncUserProfile } from '../api/users.js'
import { useAuth } from '../context/AuthContext.jsx'
import { getFirebaseAuthErrorMessage } from '../utils/authErrors.js'
import {
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from '../components/Icons.jsx'
// Shared form styles (.lf-*) come from the Login page; Sign Up only adds its own on top.
import './LoginPage.css'
import './SignUpPage.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

// Simple password-strength hint (0 to 4). It only guides the user, it is not a security check.
function passwordStrength(pw) {
  if (!pw) return { score: 0, label: '' }
  let score = 0
  if (pw.length >= MIN_PASSWORD_LENGTH) score += 1
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1
  if (/\d/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) score += 1
  const label = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][pw.length < MIN_PASSWORD_LENGTH ? 0 : score]
  return { score: pw.length < MIN_PASSWORD_LENGTH ? 0 : score, label }
}

function VisibilityToggle({ shown, onToggle, label }) {
  const Icon = shown ? EyeOffIcon : EyeIcon
  return (
    <button
      type="button"
      className="lf-toggle"
      onClick={onToggle}
      aria-label={`${shown ? 'Hide' : 'Show'} ${label}`}
      aria-pressed={shown}
    >
      <Icon size={18} />
    </button>
  )
}

export default function SignUpPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionMethod, setSubmissionMethod] = useState('')
  const [formError, setFormError] = useState('')
  const [pendingProfileSync, setPendingProfileSync] = useState(null)
  const { setAuthFlow } = useAuth()

  useEffect(() => {
    const previous = document.title
    document.title = 'Create account | CertiCheck'
    return () => {
      document.title = previous
    }
  }, [])

  const strength = passwordStrength(password)

  const validate = () => {
    const next = {}
    if (fullName.trim().length < 2) next.fullName = 'Enter your full name.'
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Create a password.'
    else if (password.length < MIN_PASSWORD_LENGTH)
      next.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
    if (!confirm) next.confirm = 'Confirm your password.'
    else if (confirm !== password) next.confirm = 'Passwords do not match.'
    if (!agree) next.agree = 'Please accept the Terms and Conditions to continue.'
    return next
  }

  const completeRegistration = async (registration) => {
    if (registration.phase !== 'signout') {
      try {
        await syncUserProfile(registration.user, registration.profile)
      } catch (error) {
        setPendingProfileSync({ ...registration, phase: 'sync' })
        setFormError(
          error instanceof Error
            ? error.message
            : 'Profile synchronization failed. Please retry.'
        )
        return
      }
    }

    try {
      await signOut(auth)
    } catch {
      setPendingProfileSync({ ...registration, phase: 'signout' })
      setFormError('Your profile was saved, but Firebase could not sign you out. Please retry.')
      return
    }

    setPendingProfileSync(null)
    setAuthFlow('')
    window.location.assign(`/login?registration=${registration.destination}`)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || pendingProfileSync) return

    const next = validate()
    setErrors(next)
    setFormError('')
    if (Object.keys(next).length > 0) return

    setIsSubmitting(true)
    setSubmissionMethod('email')
    setAuthFlow('signup')
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password)
      let profileSaved = true
      try {
        await updateProfile(user, { displayName: fullName.trim() })
      } catch {
        profileSaved = false
      }

      await completeRegistration({
        user,
        profile: { fullName: fullName.trim() },
        destination: profileSaved ? 'success' : 'profile-warning',
      })
    } catch (error) {
      setAuthFlow('')
      setFormError(getFirebaseAuthErrorMessage(error))
    } finally {
      setIsSubmitting(false)
      setSubmissionMethod('')
    }
  }

  const handleGoogleSignUp = async () => {
    if (isSubmitting || pendingProfileSync) return

    setFormError('')
    setErrors({})
    setIsSubmitting(true)
    setSubmissionMethod('google')
    setAuthFlow('signup')
    try {
      const googleProvider = new GoogleAuthProvider()
      googleProvider.setCustomParameters({ prompt: 'select_account' })
      const result = await signInWithPopup(auth, googleProvider)
      const additionalInfo = getAdditionalUserInfo(result)
      if (!additionalInfo) {
        await signOut(auth)
        setAuthFlow('')
        setFormError('We could not verify the Google account result. Please try again.')
        return
      }

      await completeRegistration({
        user: result.user,
        profile: {
          fullName: result.user.displayName,
          profilePicture: result.user.photoURL,
        },
        destination: additionalInfo.isNewUser ? 'success' : 'already-exists',
      })
    } catch (error) {
      if (auth.currentUser) {
        try {
          await signOut(auth)
          setAuthFlow('')
        } catch {
          setFormError('Google sign-in completed, but we could not sign you out. Please try again.')
          return
        }
      } else {
        setAuthFlow('')
      }
      setFormError(getFirebaseAuthErrorMessage(error))
    } finally {
      setIsSubmitting(false)
      setSubmissionMethod('')
    }
  }

  const handleRetryProfileSync = async () => {
    if (!pendingProfileSync || isSubmitting) return

    setIsSubmitting(true)
    setSubmissionMethod('retry')
    setFormError('')
    setAuthFlow('signup')
    try {
      await completeRegistration(pendingProfileSync)
    } finally {
      setIsSubmitting(false)
      setSubmissionMethod('')
    }
  }

  return (
    <AuthLayout
      visual={
        <AuthVisual
          eyebrow="Join CertiCheck"
          title={
            <>
              Smarter screening starts with <span>one account</span>
            </>
          }
          text="Upload an NPTEL certificate and review extracted details and explainable document-risk indicators."
        />
      }
    >
      <div className="lf-head">
        <h1>Create your account</h1>
        <p>Join CertiCheck and make certificate screening smarter.</p>
      </div>

      <form className="lf-form su-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="fullName"
          name="fullName"
          type="text"
          label="Full name"
          placeholder="Enter your full name"
          icon={UserIcon}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
          required
        />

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

        <div className="su-password">
          <FormField
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="Create a password"
            icon={LockIcon}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
            action={
              <VisibilityToggle
                shown={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                label="password"
              />
            }
          />

          <div className="su-strength" data-score={strength.score}>
            <div className="su-strength-bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <p aria-live="polite">
              {password ? (
                <>
                  Password strength: <b>{strength.label}</b>
                </>
              ) : (
                `Use at least ${MIN_PASSWORD_LENGTH} characters.`
              )}
            </p>
          </div>
        </div>

        <FormField
          id="confirmPassword"
          name="confirmPassword"
          type={showConfirm ? 'text' : 'password'}
          label="Confirm password"
          placeholder="Re-enter your password"
          icon={LockIcon}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
          required
          action={
            <VisibilityToggle
              shown={showConfirm}
              onToggle={() => setShowConfirm((v) => !v)}
              label="confirm password"
            />
          }
        />

        <div className={`su-terms ${errors.agree ? 'su-terms--invalid' : ''}`}>
          <label className="lf-check su-check">
            <input
              id="agree"
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              aria-invalid={errors.agree ? 'true' : undefined}
              aria-describedby={errors.agree ? 'agree-error' : undefined}
            />
            <span>
              I agree to the{' '}
              <a
                href="/terms-and-conditions"
                target="_blank"
                rel="noopener noreferrer"
                className="lf-link"
              >
                Terms and Conditions
              </a>
            </span>
          </label>
          {errors.agree && (
            <p id="agree-error" className="field-error" role="alert">
              {errors.agree}
            </p>
          )}
        </div>

        {formError && (
          <p className="lf-note" role="alert">
            <InfoIcon size={16} />
            <span>{formError}</span>
          </p>
        )}

        {pendingProfileSync && (
          <button
            type="button"
            className="btn btn-secondary lf-submit"
            onClick={handleRetryProfileSync}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {submissionMethod === 'retry'
              ? 'Retrying...'
              : pendingProfileSync.phase === 'signout'
                ? 'Retry sign out'
                : 'Retry profile synchronization'}
          </button>
        )}

        <button
          type="submit"
          className="btn btn-primary lf-submit"
          disabled={isSubmitting || Boolean(pendingProfileSync)}
          aria-busy={isSubmitting}
        >
          {submissionMethod === 'email' ? 'Creating account…' : 'Create Account'}
        </button>

        <div className="lf-divider" role="separator" aria-label="or">
          <span>or</span>
        </div>

        <button
          type="button"
          className="btn btn-secondary lf-google"
          onClick={handleGoogleSignUp}
          disabled={isSubmitting || Boolean(pendingProfileSync)}
          aria-busy={isSubmitting}
        >
          <GoogleLogo />
          {submissionMethod === 'google' ? 'Please wait…' : 'Continue with Google'}
        </button>
      </form>

      <p className="lf-switch">
        Already have an account?{' '}
        <a href="/login" className="lf-link">
          Log in
        </a>
      </p>
    </AuthLayout>
  )
}
