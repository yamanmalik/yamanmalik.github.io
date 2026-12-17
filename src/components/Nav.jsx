import { useEffect, useState } from 'react'

const LINKS = [
  { href: '#about', label: 'About' },
  { href: '#experience', label: 'Experience' },
  { href: '#education', label: 'Education' },
  { href: '#skills', label: 'Skills' },
  { href: '/travel/', label: 'Travel', page: true },
  { href: '#contact', label: 'Contact' },
]

// Fade the current page out, then load the next one (which fades itself in).
export function goTo(e, href) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return
  e.preventDefault()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.location.href = href
    return
  }
  document.body.classList.add('page-leave')
  setTimeout(() => (window.location.href = href), 450)
}

// On the travel page, section links point back to the homepage.
export default function Nav({ home = true }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''}`}>
      <div className="nav__inner wrap">
        <a href={home ? '#' : '/'} className="nav__brand" onClick={home ? undefined : (e) => goTo(e, '/')}>
          YM
        </a>

        <nav className={`nav__links ${open ? 'nav__links--open' : ''}`}>
          {LINKS.map((l) => {
            const href = l.page || home ? l.href : `/${l.href}`
            const active = l.page && !home
            return (
              <a
                key={l.href}
                href={href}
                className={active ? 'is-active' : undefined}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  setOpen(false)
                  if (active) e.preventDefault()
                  else if (l.page || !home) goTo(e, href)
                }}
              >
                {l.label}
              </a>
            )
          })}
        </nav>

        <div className="nav__socials">
          <a href="https://www.linkedin.com/in/yamanmalik/" aria-label="LinkedIn" target="_blank" rel="noreferrer">
            <img src="/assets/linkedin-white.png" width="20" height="20" alt="LinkedIn" />
          </a>
          <a href="https://github.com/yamanmalik" aria-label="GitHub" target="_blank" rel="noreferrer">
            <img src="/assets/github.png" width="20" height="20" alt="GitHub" />
          </a>
        </div>

        <button
          className="nav__toggle"
          aria-label="Toggle navigation"
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}
