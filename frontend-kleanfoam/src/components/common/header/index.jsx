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
        <span className="brand-mark">K</span>
        <span>
          <b>KLEANFOAM</b>
          <small>GROUP · CLEANING · LAUNDRY · AUTO CARE</small>
        </span>
      </Link>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-label="Toggle navigation"
      >
        ☰
      </button>

      <nav className={menuOpen ? 'nav open' : 'nav'} aria-label="Main navigation">
        <NavLink to="/services" onClick={closeMenu}>
          Services
        </NavLink>
        <NavLink to="/about" onClick={closeMenu}>
          About
        </NavLink>
        <NavLink to="/service-areas" onClick={closeMenu}>
          Service areas
        </NavLink>
        <NavLink to="/blog" onClick={closeMenu}>
          Journal
        </NavLink>
        <NavLink to="/contact" onClick={closeMenu}>
          Contact
        </NavLink>
        {user?.is_admin && (
          <NavLink to="/admin/bookings" onClick={closeMenu}>
            Admin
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
