import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { SeoHead } from '../common/SeoHead'

const ADMIN_NAV = [
  { to: '/admin/bookings', label: 'Bookings', icon: '📅' },
  { to: '/admin/customers', label: 'Customers', icon: '👥' },
  { to: '/admin/services', label: 'Services', icon: '✨' },
  { to: '/admin/service-areas', label: 'Service Areas', icon: '📍' },
  { to: '/admin/blogs', label: 'Blogs', icon: '📝' },
  { to: '/admin/reviews', label: 'Reviews', icon: '★' },
  { to: '/admin/messages', label: 'Messages', icon: '✉️' },
  { to: '/admin/settings', label: 'Settings', icon: '⚙️' },
]

export function AdminLayout({ title, subtitle, actions, children }) {
  const { user, unreadCount, logout } = useApp()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/account/login')
  }

  return (
    <>
      <SeoHead title={`Admin — ${title}`} noIndex />
      <div className="admin-shell">
        <aside
          className={sidebarOpen ? 'admin-sidebar open' : 'admin-sidebar'}
          aria-label="Admin sidebar"
        >
          <div className="admin-sidebar-head">
            <Link to="/" className="admin-brand">
              <img
                src="/kleanfoam-logo.jpg"
                alt="Kleanfoam Group"
                className="admin-brand-logo"
              />
            </Link>
            <button
              type="button"
              className="admin-sidebar-close"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              ×
            </button>
          </div>

          <div className="admin-role-pill">
            <span>ADMIN PORTAL</span>
            <strong>{user?.full_name || user?.email}</strong>
            {unreadCount > 0 && (
              <small className="admin-unread-pill">
                {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
              </small>
            )}
          </div>

          <nav className="admin-sidebar-nav" aria-label="Admin modules">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  isActive ? 'admin-nav-item active' : 'admin-nav-item'
                }
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="admin-sidebar-foot">
            <Link to="/" className="admin-nav-secondary">
              View public website ↗
            </Link>
            <Link to="/account/dashboard" className="admin-nav-secondary">
              Notifications &amp; Account
            </Link>
            <button
              type="button"
              className="admin-logout-btn"
              onClick={handleLogout}
            >
              Sign out ↗
            </button>
          </div>
        </aside>

        <div className="admin-workspace">
          <div className="admin-topbar">
            <div className="admin-topbar-title">
              <button
                type="button"
                className="admin-menu-trigger"
                aria-label="Open admin menu"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen(true)}
              >
                ☰ Menu
              </button>
              <div>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="admin-topbar-actions">{actions}</div>}
          </div>

          <div className="admin-content">{children}</div>
        </div>
      </div>
    </>
  )
}

export default AdminLayout
