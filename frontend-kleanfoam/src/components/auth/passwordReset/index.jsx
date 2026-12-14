import { useId, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { useApp } from '../../../context/useApp'
import { apiRequest } from '../../../utils/api'
import { URLS } from '../../../utils/urls'
import { SeoHead } from '../../common/SeoHead'

export function PasswordReset() {
  const { flash } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const formId = useId()

  const initialUid = searchParams.get('uid') || ''
  const initialToken = searchParams.get('token') || ''

  const [mode, setMode] = useState(
    initialUid && initialToken ? 'confirm' : 'request'
  )
  const [email, setEmail] = useState('')
  const [uid, setUid] = useState(initialUid)
  const [token, setToken] = useState(initialToken)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleRequestSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const response = await apiRequest(URLS.passwordReset, {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setSent(true)
      flash(
        response.detail ||
          'If an account with that email exists, reset instructions have been sent.'
      )
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmSubmit = async (event) => {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      flash('New password and confirmation password do not match.', true)
      return
    }
    setBusy(true)
    try {
      const response = await apiRequest(URLS.passwordResetConfirm, {
        method: 'POST',
        body: JSON.stringify({
          uid: uid.trim(),
          token: token.trim(),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      })
      flash(response.detail || 'Your password has been reset successfully.')
      navigate('/account/login')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SeoHead title="Reset Password" noIndex />
      <main className="auth-wrap">
        <div className="auth-copy">
          <img
            src="/kleanfoam-logo.jpg"
            alt="Kleanfoam Group"
            className="auth-brand-logo"
          />
          <div className="section-kicker">PASSWORD RECOVERY</div>
          <h1>
            {mode === 'confirm'
              ? 'Choose a new password.'
              : 'Reset your password.'}
          </h1>
          <p>
            {mode === 'confirm'
              ? 'Enter the reset details from your email and choose a strong new password.'
              : 'Enter the email address linked to your Kleanfoam account and we will send you a reset link.'}
          </p>
        </div>

        {mode === 'request' ? (
          <form className="auth-card" onSubmit={handleRequestSubmit}>
            <h2>Forgot password</h2>

            {sent && (
              <p className="success-inline" role="status">
                Check your email inbox (or server console in development) for
                your reset link and code.
              </p>
            )}

            <div className="field">
              <label htmlFor={`${formId}-email`}>Email address</label>
              <input
                id={`${formId}-email`}
                required
                type="email"
                name="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <button
              type="submit"
              className="button submit-button"
              disabled={busy}
            >
              {busy ? 'Sending link…' : 'Send reset instructions'} <span>↗</span>
            </button>

            <div className="auth-links">
              <p>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setMode('confirm')}
                >
                  Already have a reset UID and token?
                </button>
              </p>
              <p>
                Remembered your password?{' '}
                <Link to="/account/login">Sign in</Link>
              </p>
            </div>
          </form>
        ) : (
          <form className="auth-card" onSubmit={handleConfirmSubmit}>
            <h2>Set new password</h2>

            <div className="field">
              <label htmlFor={`${formId}-uid`}>Reset UID</label>
              <input
                id={`${formId}-uid`}
                required
                type="text"
                name="uid"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={uid}
                onChange={(event) => setUid(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-token`}>Reset token</label>
              <input
                id={`${formId}-token`}
                required
                type="text"
                name="token"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={token}
                onChange={(event) => setToken(event.target.value)}
              />
            </div>

            <div className="field">
              <div className="label-row">
                <label htmlFor={`${formId}-new-pw`}>New password</label>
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
                id={`${formId}-new-pw`}
                required
                type={showPassword ? 'text' : 'password'}
                minLength={8}
                name="new_password"
                autoComplete="new-password"
                aria-describedby={`${formId}-pw-hint`}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-confirm-pw`}>
                Confirm new password
              </label>
              <input
                id={`${formId}-confirm-pw`}
                required
                type={showPassword ? 'text' : 'password'}
                minLength={8}
                name="confirm_password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>

            <button
              type="submit"
              className="button submit-button"
              disabled={busy}
            >
              {busy ? 'Resetting…' : 'Reset password'} <span>↗</span>
            </button>

            <div className="auth-links">
              <p>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setMode('request')}
                >
                  Request a new reset email
                </button>
              </p>
              <p>
                <Link to="/account/login">Back to sign in</Link>
              </p>
            </div>
          </form>
        )}
      </main>
    </>
  )
}

export default PasswordReset
