import { useState } from 'react'
import { Link, NavLink, Outlet, useMatch, useNavigate } from 'react-router-dom'
import { AUTH_STATES } from '../auth/authState.js'
import { useFirebaseAuth } from '../auth/useFirebaseAuth.js'
import { DEMO_UNREAD_COUNTS, formatUnreadCount } from '../data/demoUnreadCounts.js'
import Icon from './Icon.jsx'

function getNavigationAriaLabel(item) {
  const count = item.unreadKey ? DEMO_UNREAD_COUNTS[item.unreadKey] : 0
  if (count < 1) return item.label

  const noun = item.unreadKey === 'messages' ? 'message' : 'notification'
  return `${item.label}, ${count} unread ${noun}${count === 1 ? '' : 's'}`
}

function NavigationLinkContent({ item }) {
  const unreadCount = item.unreadKey ? DEMO_UNREAD_COUNTS[item.unreadKey] : 0

  return (
    <>
      {item.icon && (
        <span className="nav-icon-with-badge" aria-hidden="true">
          <Icon name={item.icon} size={20} />
          {unreadCount > 0 && (
            <span className="nav-unread-badge">{formatUnreadCount(unreadCount)}</span>
          )}
        </span>
      )}
      <span className="nav-item-label">{item.label}</span>
    </>
  )
}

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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const {
    authState,
    isLoading,
    isVerifiedStudent,
    user,
    signOut,
  } = useFirebaseAuth()
  const studentProfileMatch = useMatch('/students/:studentId')
  const navigate = useNavigate()
  const links = [
    { to: '/explore', label: 'Explore helpers' },
    { to: '/messages', label: 'Messages', icon: 'message', unreadKey: 'messages' },
    { to: '/notifications', label: 'Notifications', icon: 'bell', unreadKey: 'notifications' },
    ...(isVerifiedStudent
      ? [
          { to: '/profile', label: 'Profile' },
          { to: '/dashboard', label: 'Dashboard' },
          { to: '/help-requests', label: 'Help requests' },
        ]
      : []),
    { to: '/about', label: 'About' },
  ]

  function closeMenu() {
    setMenuOpen(false)
    setProfileMenuOpen(false)
  }

  async function handleSignOut() {
    setIsSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
      closeMenu()
      navigate('/', { replace: true })
    } catch (error) {
      setSignOutError(error?.message || 'Unable to sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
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
                aria-label={getNavigationAriaLabel(link)}
                onClick={closeMenu}
              >
                <NavigationLinkContent item={link} />
              </NavLink>
            ))}
          </div>
          <div className="primary-nav__actions">
            {isLoading ? (
              <span className="primary-nav__auth-status" role="status">Checking account...</span>
            ) : isVerifiedStudent ? (
              <div className="profile-menu">
                <button
                  className="profile-menu__trigger"
                  type="button"
                  aria-expanded={profileMenuOpen}
                  aria-controls="profile-menu-options"
                  onClick={() => setProfileMenuOpen((open) => !open)}
                >
                  <span className="profile-menu__avatar" aria-hidden="true">
                    {(user?.displayName || user?.email || 'AI').trim().slice(0, 1).toUpperCase()}
                  </span>
                  <span>{user?.displayName?.trim() || 'My account'}</span>
                  <Icon name="chevron" size={15} />
                </button>
                {profileMenuOpen && (
                  <div className="profile-menu__options" id="profile-menu-options">
                    <span className="profile-menu__email">{user?.email}</span>
                    <Link to="/profile" onClick={closeMenu}>My profile</Link>
                    <Link to="/skills/new" onClick={closeMenu}>Offer a skill</Link>
                    <Link to="/skills/mine" onClick={closeMenu}>My skills</Link>
                    <button type="button" onClick={handleSignOut} disabled={isSigningOut}>
                      {isSigningOut ? 'Signing out...' : 'Log out'}
                    </button>
                  </div>
                )}
              </div>
            ) : authState === AUTH_STATES.VERIFICATION_REQUIRED ? (
              <Link className="button button--outline button--compact" to="/auth" onClick={closeMenu}>
                Verify email
              </Link>
            ) : authState === AUTH_STATES.INELIGIBLE_ACCOUNT ? (
              <button
                className="button button--outline button--compact"
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                {isSigningOut ? 'Signing out...' : 'Sign out'}
              </button>
            ) : (
              <>
                <Link className="button button--outline button--compact" to="/auth" onClick={closeMenu}>
                  Log in
                </Link>
                <Link className="button button--primary button--compact" to="/auth" onClick={closeMenu}>
                  Get started <Icon name="arrow" size={15} />
                </Link>
              </>
            )}
            {authState === AUTH_STATES.INELIGIBLE_ACCOUNT && (
              <p className="primary-nav__auth-error" role="status">AIUB student email required</p>
            )}
            {signOutError && <p className="primary-nav__auth-error" role="alert">{signOutError}</p>}
          </div>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  const developerPortfolioUrl = 'https://ih6297191-sudo.github.io/portfolio/'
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
          <Link to="/skills/new">Offer a skill</Link>
          <Link to="/skills/mine">My skills</Link>
        </div>
        <div className="site-footer__links">
          <span>LEGAL</span>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </div>
      <div className="site-footer__bottom content-width">
        <span>
          © {new Date().getFullYear()} CampusConnect · Developed by{' '}
          <a
            href={developerPortfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit ISMAIL SIDDIQUEE's portfolio"
          >
            ISMAIL SIDDIQUEE
          </a>
        </span>
        <span>Give Help. Get Help. Grow Together.</span>
      </div>
    </footer>
  )
}

function MobileBottomNav() {
  const studentProfileMatch = useMatch('/students/:studentId')
  const items = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/explore', label: 'Explore', icon: 'compass', activeOnStudentProfile: true },
    { to: '/messages', label: 'Messages', icon: 'message', end: true, unreadKey: 'messages' },
    { to: '/notifications', label: 'Notifications', icon: 'bell', end: true, unreadKey: 'notifications' },
    { to: '/profile', label: 'Profile', icon: 'user', end: true },
  ]

  return (
    <nav className="mobile-bottom-nav" aria-label="Primary mobile navigation">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          aria-label={getNavigationAriaLabel(item)}
          className={({ isActive }) => (
            isActive || (item.activeOnStudentProfile && studentProfileMatch)
              ? 'mobile-bottom-nav__link mobile-bottom-nav__link--active'
              : 'mobile-bottom-nav__link'
          )}
        >
          <NavigationLinkContent item={item} />
        </NavLink>
      ))}
    </nav>
  )
}

export default function SiteLayout() {
  return (
    <div className="site-layout">
      <Header />
      <main className="site-main"><Outlet /></main>
      <Footer />
      <MobileBottomNav />
    </div>
  )
}
