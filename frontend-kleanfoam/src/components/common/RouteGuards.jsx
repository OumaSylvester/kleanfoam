import { Navigate } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { Button } from './Button'

export function ContentPage({ title, kicker = 'KLEANFOAM GROUP', children }) {
  return (
    <main className="page-main">
      <div className="page-hero">
        <div className="section-kicker">{kicker}</div>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  )
}

export function RequireAuth({ children }) {
  const { user, authReady } = useApp()
  if (!authReady) {
    return (
      <main className="page-main">
        <p className="muted">Checking your session…</p>
      </main>
    )
  }
  if (!user) {
    return <Navigate to="/account/login" replace />
  }
  return children
}

export function RequireAdmin({ children }) {
  const { user, authReady } = useApp()
  if (!authReady) {
    return (
      <main className="page-main">
        <p className="muted">Checking permissions…</p>
      </main>
    )
  }
  if (!user) {
    return <Navigate to="/account/login" replace />
  }
  if (!user.is_admin) {
    return (
      <ContentPage title="Access restricted" kicker="ADMINISTRATION">
        <p>
          You need administrator privileges to manage customers, services, or
          bookings.
        </p>
        <Button to="/account/dashboard" secondary>
          Return to your dashboard
        </Button>
      </ContentPage>
    )
  }
  return children
}
