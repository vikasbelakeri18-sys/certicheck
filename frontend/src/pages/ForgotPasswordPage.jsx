import { useEffect, useState } from 'react'
import { sendPasswordResetEmail } from 'firebase/auth'
import AuthLayout from '../components/AuthLayout.jsx'
import FormField from '../components/FormField.jsx'
import { InfoIcon, MailIcon } from '../components/Icons.jsx'
import { auth } from '../firebase/firebase.js'
import { getPasswordResetErrorMessage } from '../utils/authErrors.js'
import './LoginPage.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const previous = document.title
    document.title = 'Reset password | CertiCheck'
    return () => {
      document.title = previous
    }
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setStatus('')

    if (!email.trim() || !EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setStatus('If an account exists for this email, a password reset link has been sent.')
    } catch (requestError) {
      if (requestError?.code === 'auth/user-not-found') {
        setStatus('If an account exists for this email, a password reset link has been sent.')
      } else {
        setError(getPasswordResetErrorMessage(requestError))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <div className="lf-head">
        <h1>Reset your password</h1>
        <p>Enter your email address and we&apos;ll send a password reset link if an account exists.</p>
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
          onChange={(event) => setEmail(event.target.value)}
          error={error && error === 'Enter a valid email address.' ? error : undefined}
          required
        />

        {error && error !== 'Enter a valid email address.' && (
          <p className="lf-note" role="alert">
            <InfoIcon size={16} />
            <span>{error}</span>
          </p>
        )}

        {status && (
          <p className="lf-note" role="status">
            <InfoIcon size={16} />
            <span>{status}</span>
          </p>
        )}

        <button type="submit" className="btn btn-primary lf-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>

      <p className="lf-switch">
        Remember your password?{' '}
        <a href="/login" className="lf-link">
          Log in
        </a>
      </p>
    </AuthLayout>
  )
}
