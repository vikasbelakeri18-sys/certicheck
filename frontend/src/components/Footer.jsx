import { Logo } from './Navbar.jsx'
import './Footer.css'

// Absolute paths so the links work from any page.
const LINKS = [
  { label: 'Home', href: '/' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'About', href: '/about' },
]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-glow" aria-hidden="true" />
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Logo href="/" />
            <p>
              CertiCheck is an AI-powered certificate screening platform that helps reviewers spot
              potential inconsistencies and decide which documents need a closer look.
            </p>
          </div>

          <nav className="footer-nav" aria-label="Footer">
            <h2>Explore</h2>
            <ul>
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} CertiCheck. All rights reserved.</p>
          <p>CertiCheck assists screening and does not replace official verification.</p>
        </div>
      </div>
    </footer>
  )
}
