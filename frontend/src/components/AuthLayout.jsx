import { Logo } from './Navbar.jsx'
import { ArrowRightIcon } from './Icons.jsx'
import AuthVisual from './AuthVisual.jsx'
import './AuthLayout.css'

/*
 * Split-screen shell for authentication pages (Login now, Sign Up later).
 *   left  : brand header + the form passed as children
 *   right : decorative CertiCheck visual (hidden on small screens)
 */
export default function AuthLayout({ children, visual = <AuthVisual /> }) {
  return (
    <div className="auth">
      <div className="auth-left">
        <header className="auth-top">
          <Logo href="/" />
          <a href="/" className="auth-back">
            <ArrowRightIcon size={16} />
            Back to home
          </a>
        </header>

        <main className="auth-main">
          <div className="auth-card">{children}</div>
        </main>

        <footer className="auth-foot">
          CertiCheck assists screening and does not replace official verification.
        </footer>
      </div>

      <div className="auth-right">{visual}</div>
    </div>
  )
}
