import { useCallback, useEffect, useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { Button } from '../common/Button'
import { SeoHead } from '../common/SeoHead'
import { PaymentModal } from './PaymentModal'

export function CustomerDashboard() {
  const {
    user,
    services,
    defaults,
    notifications,
    unreadCount,
    logout,
    flash,
    refreshUser,
    refreshReviews,
    refreshNotifications,
  } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const formId = useId()

  const [bookings, setBookings] = useState([])
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('bookings')
  const [payTarget, setPayTarget] = useState(null)

  const [profileForm, setProfileForm] = useState(() => ({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
  }))
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
  })
  const [reviewForm, setReviewForm] = useState({
    service: '',
    rating: 5,
    comment: '',
  })
  const [busyProfile, setBusyProfile] = useState(false)
  const [busyReview, setBusyReview] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    const [bRes, qRes] = await Promise.allSettled([
      apiRequest(`${URLS.bookings}?page_size=50`),
      apiRequest(`${URLS.quotes}?page_size=50`),
    ])
    if (bRes.status === 'fulfilled') {
      setBookings(bRes.value.results || bRes.value)
    }
    if (qRes.status === 'fulfilled') {
      setQuotes(qRes.value.results || qRes.value)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      apiRequest(`${URLS.bookings}?page_size=50`),
      apiRequest(`${URLS.quotes}?page_size=50`),
    ]).then(([bRes, qRes]) => {
      if (!active) return
      if (bRes.status === 'fulfilled') {
        setBookings(bRes.value.results || bRes.value)
      }
      if (qRes.status === 'fulfilled') {
        setQuotes(qRes.value.results || qRes.value)
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const cardRef =
      searchParams.get('reference') || searchParams.get('trxref')
    if (!cardRef) return
    apiRequest(URLS.paystackVerify(cardRef))
      .then((tx) => {
        if (tx.status === 'success') {
          flash('Card payment confirmed!')
          loadData()
        } else {
          flash(tx.result_description || 'Payment verification pending.', true)
        }
      })
      .catch((err) => flash(err.message, true))
      .finally(() => {
        setSearchParams({}, { replace: true })
      })
  }, [searchParams, setSearchParams, flash, loadData])

  const handleQuoteDecision = async (quoteId, decision) => {
    try {
      await apiRequest(URLS.quoteRespond(quoteId), {
        method: 'POST',
        body: JSON.stringify({ decision }),
      })
      flash(`Quotation ${decision}.`)
      loadData()
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleMarkNotificationRead = async (id) => {
    try {
      await apiRequest(URLS.notificationMarkRead(id), { method: 'POST' })
      await refreshNotifications()
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await apiRequest(URLS.notificationMarkAllRead, { method: 'POST' })
      await refreshNotifications()
      flash('All notifications marked as read.')
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleProfileSave = async (event) => {
    event.preventDefault()
    setBusyProfile(true)
    try {
      await apiRequest(URLS.me, {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      })
      await refreshUser()
      flash('Your profile details have been updated.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyProfile(false)
    }
  }

  const handlePasswordChange = async (event) => {
    event.preventDefault()
    setBusyProfile(true)
    try {
      await apiRequest(URLS.changePassword, {
        method: 'POST',
        body: JSON.stringify(passwordForm),
      })
      setPasswordForm({ current_password: '', new_password: '' })
      flash('Your password has been updated.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyProfile(false)
    }
  }

  const handleReviewSubmit = async (event) => {
    event.preventDefault()
    setBusyReview(true)
    try {
      await apiRequest(URLS.reviews, {
        method: 'POST',
        body: JSON.stringify({
          service: reviewForm.service || null,
          rating: Number(reviewForm.rating),
          comment: reviewForm.comment,
          customer_name: user?.full_name || user?.email || 'Customer',
        }),
      })
      setReviewForm({ service: '', rating: 5, comment: '' })
      await refreshReviews()
      flash(
        'Thank you for your review! Our team will publish it once reviewed.'
      )
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyReview(false)
    }
  }

  return (
    <>
      <SeoHead title="My Account" noIndex />
      <main className="dashboard page-main">
        <div className="dashboard-header">
          <div>
            <div className="section-kicker">CUSTOMER PORTAL</div>
            <h1>
              Hello
              {user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.
            </h1>
            <p>
              Showing bookings and quotations matched to{' '}
              <strong>{user?.email || user?.username}</strong>.
            </p>
          </div>
          <div className="dashboard-actions">
            <Button to="/book">Book a service</Button>
            <Button to="/request-quote" secondary>
              Request a quote
            </Button>
            {user?.is_admin && (
              <Link className="button button-outline" to="/admin/bookings">
                Open Admin Portal ↗
              </Link>
            )}
            <button type="button" className="text-button" onClick={logout}>
              Sign out ↗
            </button>
          </div>
        </div>

        <div className="portal-tabs" role="tablist" aria-label="Account sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            className={
              activeTab === 'bookings' ? 'filter-pill active' : 'filter-pill'
            }
            onClick={() => setActiveTab('bookings')}
          >
            Bookings &amp; Quotes ({bookings.length + quotes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notifications'}
            className={
              activeTab === 'notifications'
                ? 'filter-pill active'
                : 'filter-pill'
            }
            onClick={() => setActiveTab('notifications')}
          >
            Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'review'}
            className={
              activeTab === 'review' ? 'filter-pill active' : 'filter-pill'
            }
            onClick={() => setActiveTab('review')}
          >
            Leave a Review
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            className={
              activeTab === 'profile' ? 'filter-pill active' : 'filter-pill'
            }
            onClick={() => setActiveTab('profile')}
          >
            Profile &amp; Password
          </button>
        </div>

        {activeTab === 'bookings' && (
          <div className="dashboard-columns">
            <section>
              <div className="section-heading">
                <h2>Your bookings</h2>
                <span>{bookings.length} total</span>
              </div>
              {loading ? (
                <p className="muted">Loading bookings…</p>
              ) : bookings.length > 0 ? (
                bookings.map((booking) => {
                  const canPay =
                    booking.amount &&
                    Number(booking.amount) > 0 &&
                    booking.payment_status !== 'paid' &&
                    booking.status !== 'cancelled'

                  return (
                    <article className="request-row" key={booking.id}>
                      <div className="request-row-main">
                        <small>
                          {booking.invoice_number || booking.reference}
                        </small>
                        <h3>{booking.service_name}</h3>
                        <p>
                          {booking.location} ·{' '}
                          {booking.preferred_date || 'Date to be confirmed'}
                          {booking.preferred_time &&
                            ` (${booking.preferred_time})`}
                        </p>
                        {booking.weight_kg && (
                          <p>
                            Measured weight: <b>{booking.weight_kg} kg</b>
                          </p>
                        )}
                        {booking.amount && (
                          <p className="request-amount">
                            Invoice: <strong>{formatKES(booking.amount)}</strong>{' '}
                            · Payment:{' '}
                            <span
                              className={`pay-badge pay-${booking.payment_status}`}
                            >
                              {booking.payment_status_label ||
                                booking.payment_status}
                            </span>
                          </p>
                        )}
                        {canPay && (
                          <p className="paybill-card-hint">
                            M-Pesa Paybill: <b>{defaults.paybill}</b> · Acc:{' '}
                            <b>{defaults.acc}</b>
                          </p>
                        )}
                        {booking.history?.length > 0 && (
                          <p className="request-history-note">
                            Latest update:{' '}
                            {booking.history[booking.history.length - 1].note ||
                              booking.status_label}
                          </p>
                        )}
                      </div>
                      <div className="request-row-actions">
                        <span className={`status status-${booking.status}`}>
                          {booking.status_label || booking.status}
                        </span>
                        {canPay && (
                          <button
                            type="button"
                            className="button button-sm"
                            onClick={() =>
                              setPayTarget({
                                title: 'Pay for booking',
                                bookingId: booking.id,
                                bookingReference: booking.reference,
                                invoiceNumber: booking.invoice_number,
                                serviceName: booking.service_name,
                                amount: booking.amount,
                                phone: booking.phone,
                              })
                            }
                          >
                            Pay Now ↗
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })
              ) : (
                <div className="empty-state">
                  No bookings yet. Your submitted requests will appear here.
                </div>
              )}
            </section>

            <section>
              <div className="section-heading">
                <h2>Your quotations</h2>
                <span>{quotes.length} total</span>
              </div>
              {loading ? (
                <p className="muted">Loading quotations…</p>
              ) : quotes.length > 0 ? (
                quotes.map((quote) => (
                  <article className="request-row" key={quote.id}>
                    <div className="request-row-main">
                      <small>{quote.reference}</small>
                      <h3>
                        {quote.service_names?.length
                          ? quote.service_names.join(', ')
                          : 'Quote request'}
                      </h3>
                      <p>
                        {quote.location} ·{' '}
                        {new Date(quote.created_at).toLocaleDateString()}
                      </p>
                      {quote.quoted_amount && (
                        <p className="request-amount">
                          Quoted:{' '}
                          <strong>{formatKES(quote.quoted_amount)}</strong>
                          {quote.valid_until &&
                            ` · Valid until ${quote.valid_until}`}
                        </p>
                      )}
                      {quote.terms && (
                        <p className="request-history-note">{quote.terms}</p>
                      )}
                    </div>
                    <div className="request-row-actions">
                      <span className={`status status-${quote.status}`}>
                        {quote.status_label || quote.status}
                      </span>
                      {(quote.status === 'prepared' ||
                        quote.status === 'sent') && (
                        <div className="quote-decision-btns">
                          <button
                            type="button"
                            className="button button-sm"
                            onClick={() =>
                              handleQuoteDecision(quote.id, 'accepted')
                            }
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="button button-outline button-sm"
                            onClick={() =>
                              handleQuoteDecision(quote.id, 'declined')
                            }
                          >
                            Decline
                          </button>
                        </div>
                      )}
                      {quote.status === 'accepted' &&
                        quote.quoted_amount &&
                        Number(quote.quoted_amount) > 0 && (
                          <button
                            type="button"
                            className="button button-sm"
                            onClick={() =>
                              setPayTarget({
                                title: 'Pay accepted quotation',
                                quoteId: quote.id,
                                quoteReference: quote.reference,
                                invoiceNumber: String(quote.reference).slice(
                                  0,
                                  12
                                ),
                                serviceName:
                                  quote.service_names?.join(', ') ||
                                  'Quoted Services',
                                amount: quote.quoted_amount,
                                phone: quote.phone,
                              })
                            }
                          >
                            Pay Quote ↗
                          </button>
                        )}
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty-state">No quotation requests yet.</div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'notifications' && (
          <section className="portal-card">
            <div className="section-heading">
              <h2>Your notifications</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="button button-outline button-sm"
                  onClick={handleMarkAllRead}
                >
                  Mark all as read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="empty-state">
                You have no notifications yet. Invoices, booking updates, and
                support replies will appear here.
              </div>
            ) : (
              <div className="notifications-list">
                {notifications.map((notif) => (
                  <article
                    key={notif.id}
                    className={
                      notif.is_read
                        ? 'notification-item'
                        : 'notification-item unread'
                    }
                  >
                    <div>
                      <small className="section-kicker">
                        {notif.notification_type} ·{' '}
                        {new Date(notif.created_at).toLocaleString()}
                      </small>
                      <h3>{notif.title}</h3>
                      <p>{notif.message}</p>
                    </div>
                    <div className="notification-actions">
                      {notif.action_url && (
                        <Link className="button button-sm" to={notif.action_url}>
                          {notif.action_label || 'Open'} ↗
                        </Link>
                      )}
                      {!notif.is_read && (
                        <button
                          type="button"
                          className="action-btn"
                          onClick={() => handleMarkNotificationRead(notif.id)}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'review' && (
          <section className="portal-card">
            <div className="google-review-callout">
              <div>
                <span className="section-kicker">ONLINE REVIEWS</span>
                <h3>Review Kleanfoam Group on Google (Preferred)</h3>
                <p className="muted">
                  Sharing a review on Google helps neighbors find reliable
                  laundry, cleaning, and car detailing care.
                </p>
              </div>
              <a
                className="button"
                href={defaults.google_review_link}
                target="_blank"
                rel="noreferrer"
              >
                Leave a Google Review (Preferred) ↗
              </a>
            </div>

            <h2>Or submit a 5-star review directly</h2>
            <form className="admin-form" onSubmit={handleReviewSubmit}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-rev-service`}>
                    Service used (optional)
                  </label>
                  <select
                    id={`${formId}-rev-service`}
                    value={reviewForm.service}
                    onChange={(event) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        service: event.target.value,
                      }))
                    }
                  >
                    <option value="">General Kleanfoam experience</option>
                    {services.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={`${formId}-rev-rating`}>
                    Rating (1 to 5 stars)
                  </label>
                  <select
                    id={`${formId}-rev-rating`}
                    value={reviewForm.rating}
                    onChange={(event) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        rating: Number(event.target.value),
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
                <label htmlFor={`${formId}-rev-comment`}>Your review</label>
                <textarea
                  id={`${formId}-rev-comment`}
                  required
                  rows={4}
                  placeholder="How did our team perform?"
                  value={reviewForm.comment}
                  onChange={(event) =>
                    setReviewForm((prev) => ({
                      ...prev,
                      comment: event.target.value,
                    }))
                  }
                />
              </div>

              <button type="submit" className="button" disabled={busyReview}>
                {busyReview ? 'Submitting…' : 'Submit review'} <span>↗</span>
              </button>
            </form>
          </section>
        )}

        {activeTab === 'profile' && (
          <div className="dashboard-columns">
            <section className="portal-card">
              <h2>Account details</h2>
              <form className="admin-form" onSubmit={handleProfileSave}>
                <div className="field">
                  <label htmlFor={`${formId}-full-name`}>Full name</label>
                  <input
                    id={`${formId}-full-name`}
                    type="text"
                    required
                    value={profileForm.full_name}
                    onChange={(event) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        full_name: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-email`}>Email address</label>
                  <input
                    id={`${formId}-email`}
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(event) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        email: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-phone`}>Phone number</label>
                  <input
                    id={`${formId}-phone`}
                    type="tel"
                    value={profileForm.phone}
                    onChange={(event) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        phone: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-address`}>Default address</label>
                  <input
                    id={`${formId}-address`}
                    type="text"
                    value={profileForm.address}
                    onChange={(event) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        address: event.target.value,
                      }))
                    }
                  />
                </div>
                <button
                  type="submit"
                  className="button"
                  disabled={busyProfile}
                >
                  Save profile <span>↗</span>
                </button>
              </form>
            </section>

            <section className="portal-card">
              <h2>Change password</h2>
              <form className="admin-form" onSubmit={handlePasswordChange}>
                <div className="field">
                  <label htmlFor={`${formId}-cur-pw`}>Current password</label>
                  <input
                    id={`${formId}-cur-pw`}
                    type="password"
                    required
                    autoComplete="current-password"
                    value={passwordForm.current_password}
                    onChange={(event) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        current_password: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-new-pw`}>New password</label>
                  <input
                    id={`${formId}-new-pw`}
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passwordForm.new_password}
                    onChange={(event) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        new_password: event.target.value,
                      }))
                    }
                  />
                </div>
                <button
                  type="submit"
                  className="button"
                  disabled={busyProfile}
                >
                  Update password <span>↗</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      <PaymentModal
        open={Boolean(payTarget)}
        target={payTarget}
        onClose={() => setPayTarget(null)}
        onPaid={() => {
          setPayTarget(null)
          loadData()
        }}
      />
    </>
  )
}

export default CustomerDashboard
