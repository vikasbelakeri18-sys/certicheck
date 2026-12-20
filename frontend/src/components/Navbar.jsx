import { useEffect, useState } from 'react'
import { ShieldCheckIcon, MenuIcon, CloseIcon } from './Icons.jsx'
import './Navbar.css'

// `newTab` links open their own page in a new browser tab.
const LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'About', href: '/about', newTab: true },
]

export function Logo({ href = '#home' }) {
  return (
    <a href={href} className="logo" aria-label="CertiCheck home">
      <span className="logo-mark">
        <ShieldCheckIcon size={20} />
      </span>
      <span className="logo-text">
        Certi<span>Check</span>
      </span>
    </a>
  )
}

/*
 * basePath: prefix for in-page (#hash) links.
 *   On the landing page it is '' so '#features' scrolls in place.
 *   On other pages pass '/' so the same link becomes '/#features'.
 */
export default function Navbar({ basePath = '' }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu with the Escape key
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const close = () => setOpen(false)

  const hash = (h) => `${basePath}${h}`

  // Attributes for a nav link: new-tab links get target/rel, the rest are in-page links.
  const linkProps = (l) =>
    l.newTab
      ? {
          href: l.href,
          target: '_blank',
          rel: 'noopener noreferrer',
          'aria-label': `${l.label} (opens in a new tab)`,
        }
      : { href: hash(l.href) }

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''} ${open ? 'navbar--open' : ''}`}>
      <div className="container navbar-inner">
        <Logo href={hash('#home')} />

        <nav className="nav-links" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.label} className="nav-link" {...linkProps(l)}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <a
            href="/login"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get Started (opens in a new tab)"
            className="btn btn-primary nav-cta"
          >
            Get Started
          </a>
          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <div className="container mobile-menu-inner">
          {LINKS.map((l) => (
            <a key={l.label} className="mobile-link" onClick={close} {...linkProps(l)}>
              {l.label}
            </a>
          ))}
          <div className="mobile-actions">
            <a
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get Started (opens in a new tab)"
              className="btn btn-primary"
              onClick={close}
            >
              Get Started
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
