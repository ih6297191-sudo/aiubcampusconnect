import { useState } from 'react'
import { Link, NavLink, Outlet, useMatch } from 'react-router-dom'
import Icon from './Icon.jsx'

const links = [
  { to: '/explore', label: 'Explore helpers' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/profile', label: 'Profile' },
  { to: '/about', label: 'About' },
]

function Brand({ inverse = false }) {
  return (
    <Link className={`brand${inverse ? ' brand--inverse' : ''}`} to="/" aria-label="CampusConnect home">
      <span className="brand__mark"><Icon name="cap" size={21} /></span>
      <span className="brand__name">Campus<span>Connect</span></span>
    </Link>
  )
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const studentProfileMatch = useMatch('/students/:studentId')

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <div className="site-header__inner content-width">
        <Brand />
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
        </button>
        <nav
          className={`primary-nav${menuOpen ? ' primary-nav--open' : ''}`}
          id="primary-navigation"
          aria-label="Main navigation"
        >
          <div className="primary-nav__links">
            <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => (isActive || (link.to === '/explore' && studentProfileMatch) ? 'active' : undefined)}
                onClick={closeMenu}
              >
                {link.label}
              </NavLink>
            ))}
          </div>
          <div className="primary-nav__actions">
            <Link className="button button--outline button--compact" to="/auth" onClick={closeMenu}>
              Log in
            </Link>
            <Link className="button button--primary button--compact" to="/auth" onClick={closeMenu}>
              Get started <Icon name="arrow" size={15} />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__main content-width">
        <div className="site-footer__brand">
          <Brand />
          <p>AIUB students learning from each other, one skill swap at a time.</p>
        </div>
        <div className="site-footer__links">
          <span>DISCOVER</span>
          <Link to="/explore">Find a helper</Link>
          <Link to="/about">How it works</Link>
        </div>
        <div className="site-footer__links">
          <span>YOUR SPACE</span>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/profile">Student profile</Link>
        </div>
      </div>
      <div className="site-footer__bottom content-width">
        <span>© {new Date().getFullYear()} CampusConnect · AIUB student community</span>
        <span>Give Help. Get Help. Grow Together.</span>
      </div>
    </footer>
  )
}

export default function SiteLayout() {
  return (
    <>
      <Header />
      <main className="site-main"><Outlet /></main>
      <Footer />
    </>
  )
}
