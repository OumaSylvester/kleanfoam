import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useApp } from '../../../context/useApp'

export function Signup() {
  const { register, flash } = useApp()
  const navigate = useNavigate()
  const formId = useId()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  })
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
      await register(form)
      navigate('/account/dashboard')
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
        <h1>A better way to manage your care.</h1>
        <p>
          Create an account to keep your bookings and quotation requests
          together.
        </p>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Create your account</h2>

        <div className="field">
          <label htmlFor={`${formId}-name`}>Full name</label>
          <input
            id={`${formId}-name`}
            required
            type="text"
            name="full_name"
            autoComplete="name"
            value={form.full_name}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor={`${formId}-email`}>Email address</label>
          <span id={`${formId}-email-hint`} className="field-hint">
            Format: you@example.com
          </span>
          <input
            id={`${formId}-email`}
            required
            type="email"
            name="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={`${formId}-email-hint`}
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor={`${formId}-phone`}>Phone number</label>
          <input
            id={`${formId}-phone`}
            type="tel"
            name="phone"
            autoComplete="tel"
            value={form.phone}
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
          <span id={`${formId}-pw-hint`} className="field-hint">
            At least 8 characters.
          </span>
          <input
            id={`${formId}-password`}
            required
            type={showPassword ? 'text' : 'password'}
            minLength={8}
            name="password"
            autoComplete="new-password"
            aria-describedby={`${formId}-pw-hint`}
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="button submit-button" disabled={busy}>
          {busy ? 'Please wait…' : 'Create account'} <span>↗</span>
        </button>

        <div className="auth-links">
          <p>
            Already registered? <Link to="/account/login">Sign in</Link>
          </p>
        </div>
      </form>
    </main>
  )
}

export default Signup
