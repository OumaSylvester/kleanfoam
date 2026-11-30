import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useApp } from '../../../context/useApp'

export function Login() {
  const { login, flash } = useApp()
  const navigate = useNavigate()
  const formId = useId()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const me = await login(form)
      navigate(me?.is_admin ? '/admin/bookings' : '/account/dashboard')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-wrap">
      <div className="auth-copy">
        <div className="section-kicker">KLEANFOAM CUSTOMER ACCOUNT</div>
        <h1>Welcome back.</h1>
        <p>
          Sign in to follow your requests, review updates and manage your
          details.
        </p>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Sign in</h2>

        <div className="field">
          <label htmlFor={`${formId}-email`}>Email address</label>
          <input
            id={`${formId}-email`}
            required
            type="email"
            name="email"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <div className="label-row">
            <label htmlFor={`${formId}-password`}>Password</label>
            <button
              type="button"
              className="text-button"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id={`${formId}-password`}
            required
            type={showPassword ? 'text' : 'password'}
            minLength={8}
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="button submit-button" disabled={busy}>
          {busy ? 'Please wait…' : 'Sign in'} <span>↗</span>
        </button>

        <div className="auth-links">
          <p>
            <Link to="/account/forgot-password">Forgot your password?</Link>
          </p>
          <p>
            New to Kleanfoam?{' '}
            <Link to="/account/register">Create an account</Link>
          </p>
        </div>
      </form>
    </main>
  )
}

export default Login
