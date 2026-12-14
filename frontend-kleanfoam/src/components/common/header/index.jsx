import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { useApp } from '../../../context/useApp'

export function Header() {
  const { user } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="header">
      <Link className="brand" to="/" onClick={closeMenu}>
        <img
          src="/kleanfoam-logo.jpg"
          alt="Kleanfoam Group — A Higher Standard of Care"
          className="brand-logo"
        />
      </Link>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        aria-label="Toggle navigation"
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <nav
        id="primary-navigation"
        className={menuOpen ? 'nav open' : 'nav'}
        aria-label="Primary navigation"
      >
        <NavLink to="/services" onClick={closeMenu}>
          Services
        </NavLink>
        <NavLink to="/about" onClick={closeMenu}>
          About
        </NavLink>
        <NavLink to="/service-areas" onClick={closeMenu}>
          Areas
        </NavLink>
        <NavLink to="/blog" onClick={closeMenu}>
          Blog
        </NavLink>
        <NavLink to="/contact" onClick={closeMenu}>
          Contact
        </NavLink>
        {user?.is_admin && (
          <NavLink to="/admin/bookings" className="nav-admin-link" onClick={closeMenu}>
            Admin Portal
          </NavLink>
        )}
        <NavLink
          to={user ? '/account/dashboard' : '/account/login'}
          onClick={closeMenu}
        >
          {user ? 'My account' : 'Log in'}
        </NavLink>
        <Link className="nav-cta" to="/book" onClick={closeMenu}>
          Book a service <span>↗</span>
        </Link>
      </nav>
    </header>
  )
}

export default Header
