import { useEffect, useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'

export function ReviewPage() {
  const { user, services, defaults, refreshReviews, flash } = useApp()
  const [searchParams] = useSearchParams()
  const bookingRef = searchParams.get('booking') || ''
  const formId = useId()

  const [form, setForm] = useState(() => ({
    customer_name: user?.full_name || '',
    service: '',
    rating: 5,
    comment: '',
  }))
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!bookingRef) return
    let active = true
    apiRequest(URLS.bookingLookup(bookingRef))
      .then((booking) => {
        if (!active) return
        setForm((prev) => ({
          ...prev,
          customer_name: prev.customer_name || booking.customer_name || '',
          service: prev.service || booking.service || '',
        }))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [bookingRef])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await apiRequest(URLS.reviews, {
        method: 'POST',
        body: JSON.stringify({
          customer_name: form.customer_name,
          service: form.service || null,
          rating: Number(form.rating),
          comment: form.comment,
        }),
      })
      setSubmitted(true)
      await refreshReviews()
      flash('Thank you for your 5-star review!')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SeoHead
        title="Review Kleanfoam Group"
        description="Rate your experience with Kleanfoam Group on Google (Preferred) or leave a 5-star review directly."
        canonicalPath="/review"
      />
      <ContentPage
        title={
          <>
            How did we <em>care for you?</em>
          </>
        }
        kicker="CLIENT FEEDBACK"
      >
        <p>
          Your feedback helps us maintain a higher standard of care across
          laundry, residential &amp; office cleaning, and car detailing.
        </p>

        <div className="google-review-callout">
          <div>
            <span className="section-kicker">RECOMMENDED</span>
            <h3>
              Google Review{' '}
              <span className="preferred-tag">(Preferred)</span>
            </h3>
            <p className="muted">
              Leave us a quick rating on Google so more customers can discover
              Kleanfoam Group.
            </p>
          </div>
          <a
            className="button"
            href={defaults.google_review_link}
            target="_blank"
            rel="noreferrer"
          >
            Review us on Google (Preferred) ↗
          </a>
        </div>

        <div className="portal-card">
          <h2>Submit a direct review (out of 5)</h2>
          {submitted ? (
            <p className="success-inline" role="status">
              Thank you! Your review has been received and sent to our team.
            </p>
          ) : (
            <form className="admin-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-name`}>Your name</label>
                  <input
                    id={`${formId}-name`}
                    required
                    value={form.customer_name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        customer_name: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-svc`}>Service</label>
                  <select
                    id={`${formId}-svc`}
                    value={form.service}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, service: e.target.value }))
                    }
                  >
                    <option value="">General Kleanfoam service</option>
                    {services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-rating`}>Rating (1–5)</label>
                  <select
                    id={`${formId}-rating`}
                    value={form.rating}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        rating: Number(e.target.value),
                      }))
                    }
                  >
                    <option value={5}>5 / 5 — Excellent</option>
                    <option value={4}>4 / 5 — Very Good</option>
                    <option value={3}>3 / 5 — Good</option>
                    <option value={2}>2 / 5 — Fair</option>
                    <option value={1}>1 / 5 — Poor</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor={`${formId}-comment`}>Your feedback</label>
                <textarea
                  id={`${formId}-comment`}
                  required
                  rows={4}
                  placeholder="Tell us what went well…"
                  value={form.comment}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, comment: e.target.value }))
                  }
                />
              </div>

              <button type="submit" className="button" disabled={busy}>
                {busy ? 'Submitting…' : 'Submit review'} <span>↗</span>
              </button>
            </form>
          )}
        </div>
      </ContentPage>
    </>
  )
}

export default ReviewPage
