import { useCallback, useEffect, useId, useRef, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { AdminLayout } from '../admin/AdminLayout'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { PaymentModal } from './PaymentModal'

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PAYMENT_OPTIONS = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
  { value: 'not_applicable', label: 'Not applicable' },
  { value: 'refunded', label: 'Refunded' },
]

const SOURCE_OPTIONS = [
  { value: 'phone', label: 'Phone Call' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'online', label: 'Online' },
]

const QUOTE_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'review', label: 'Under Review' },
  { value: 'assessment', label: 'Site Assessment Required' },
  { value: 'prepared', label: 'Quotation Prepared' },
  { value: 'sent', label: 'Sent to Customer' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'expired', label: 'Expired' },
]

const EMPTY_BOOKING_FORM = {
  customer: '',
  customer_name: '',
  email: '',
  phone: '',
  service_slug: '',
  location: '',
  property_type: '',
  preferred_date: '',
  preferred_time: '',
  source: 'phone',
  status: 'scheduled',
  payment_status: 'unpaid',
  amount: '',
  details: '',
  staff_notes: '',
}

export function AdminBookings() {
  const { services, flash } = useApp()
  const formId = useId()
  const createDialogRef = useRef(null)
  const invoiceDialogRef = useRef(null)

  const [tab, setTab] = useState('bookings')
  const [bookings, setBookings] = useState([])
  const [quotes, setQuotes] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [bookingForm, setBookingForm] = useState(EMPTY_BOOKING_FORM)
  const [busyCreate, setBusyCreate] = useState(false)

  const [invoiceBooking, setInvoiceBooking] = useState(null)
  const [editingQuote, setEditingQuote] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [payTarget, setPayTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const fetchAll = useCallback(async () => {
    const [bRes, qRes, cRes] = await Promise.allSettled([
      apiRequest(`${URLS.bookings}?page_size=100`),
      apiRequest(`${URLS.quotes}?page_size=100`),
      apiRequest(`${URLS.customers}?page_size=100`),
    ])
    if (bRes.status === 'fulfilled') setBookings(bRes.value.results || bRes.value)
    if (qRes.status === 'fulfilled') setQuotes(qRes.value.results || qRes.value)
    if (cRes.status === 'fulfilled') setCustomers(cRes.value.results || cRes.value)
    setLoading(false)
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    await fetchAll()
  }, [fetchAll])

  useEffect(() => {
    let active = true
    Promise.allSettled([
      apiRequest(`${URLS.bookings}?page_size=100`),
      apiRequest(`${URLS.quotes}?page_size=100`),
      apiRequest(`${URLS.customers}?page_size=100`),
    ]).then(([bRes, qRes, cRes]) => {
      if (!active) return
      if (bRes.status === 'fulfilled') setBookings(bRes.value.results || bRes.value)
      if (qRes.status === 'fulfilled') setQuotes(qRes.value.results || qRes.value)
      if (cRes.status === 'fulfilled') setCustomers(cRes.value.results || cRes.value)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const dialog = createDialogRef.current
    if (!dialog) return
    if (showCreateModal && !dialog.open) dialog.showModal()
    else if (!showCreateModal && dialog.open) dialog.close()
  }, [showCreateModal])

  useEffect(() => {
    const dialog = invoiceDialogRef.current
    if (!dialog) return
    if (invoiceBooking && !dialog.open) dialog.showModal()
    else if (!invoiceBooking && dialog.open) dialog.close()
  }, [invoiceBooking])

  const handleCustomerPick = (customerId) => {
    const picked = customers.find((c) => String(c.id) === String(customerId))
    setBookingForm((prev) => ({
      ...prev,
      customer: customerId,
      customer_name: picked ? picked.full_name || picked.email : prev.customer_name,
      email: picked ? picked.email : prev.email,
      phone: picked ? picked.phone || '' : prev.phone,
      location: picked ? picked.address || prev.location : prev.location,
    }))
  }

  const handleServicePick = (slug) => {
    const svc = services.find((s) => s.slug === slug)
    setBookingForm((prev) => ({
      ...prev,
      service_slug: slug,
      amount:
        svc && svc.price_mode === 'starting' && svc.starting_price
          ? String(svc.starting_price)
          : prev.amount,
    }))
  }

  const handleCreateBooking = async (event) => {
    event.preventDefault()
    setBusyCreate(true)
    try {
      const payload = {
        ...bookingForm,
        customer: bookingForm.customer || null,
        preferred_date: bookingForm.preferred_date || null,
        amount: bookingForm.amount === '' ? null : bookingForm.amount,
      }
      const created = await apiRequest(URLS.bookings, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      flash(
        `Booking ${created.invoice_number || created.reference} created for ${
          created.customer_name
        }.`
      )
      setShowCreateModal(false)
      setBookingForm(EMPTY_BOOKING_FORM)
      await loadAll()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyCreate(false)
    }
  }

  const handleBookingPatch = async (bookingId, patchPayload, successMsg) => {
    try {
      const updated = await apiRequest(URLS.bookingDetail(bookingId), {
        method: 'PATCH',
        body: JSON.stringify(patchPayload),
      })
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? updated : item))
      )
      if (invoiceBooking?.id === bookingId) setInvoiceBooking(updated)
      flash(successMsg || 'Booking updated.')
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleQuoteSave = async (event) => {
    event.preventDefault()
    if (!editingQuote) return
    setBusy(true)
    try {
      const updated = await apiRequest(URLS.quoteDetail(editingQuote.id), {
        method: 'PATCH',
        body: JSON.stringify({
          status: editingQuote.status,
          quoted_amount:
            editingQuote.quoted_amount === '' ? null : editingQuote.quoted_amount,
          valid_until: editingQuote.valid_until || null,
          terms: editingQuote.terms || '',
          internal_notes: editingQuote.internal_notes || '',
        }),
      })
      setQuotes((prev) =>
        prev.map((q) => (q.id === updated.id ? updated : q))
      )
      setEditingQuote(null)
      flash('Quotation updated.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      const url =
        deleteTarget.type === 'quote'
          ? URLS.quoteDetail(deleteTarget.id)
          : URLS.bookingDetail(deleteTarget.id)
      await apiRequest(url, { method: 'DELETE' })
      if (deleteTarget.type === 'quote') {
        setQuotes((prev) => prev.filter((q) => q.id !== deleteTarget.id))
      } else {
        setBookings((prev) => prev.filter((b) => b.id !== deleteTarget.id))
      }
      flash(`${deleteTarget.type === 'quote' ? 'Quotation' : 'Booking'} deleted.`)
      setDeleteTarget(null)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      b.customer_name.toLowerCase().includes(q) ||
      b.email.toLowerCase().includes(q) ||
      (b.invoice_number || '').toLowerCase().includes(q) ||
      (b.service_name || '').toLowerCase().includes(q) ||
      (b.location || '').toLowerCase().includes(q)
    )
  })

  const stats = {
    total: bookings.length,
    notStarted: bookings.filter((b) => b.status === 'not_started').length,
    inProgress: bookings.filter((b) => b.status === 'in_progress').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
    unpaid: bookings.filter((b) => b.payment_status === 'unpaid').length,
  }

  return (
    <AdminLayout
      title="Bookings & Quotations"
      subtitle="Create phone/walk-in bookings for records and invoices, update job progress, and prepare customer quotes."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => {
            setBookingForm(EMPTY_BOOKING_FORM)
            setShowCreateModal(true)
          }}
        >
          + Book on behalf of customer
        </button>
      }
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total Bookings</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="kpi-card">
          <span>Not Started</span>
          <strong>{stats.notStarted}</strong>
        </div>
        <div className="kpi-card">
          <span>In Progress (On Ground)</span>
          <strong>{stats.inProgress}</strong>
        </div>
        <div className="kpi-card">
          <span>Completed</span>
          <strong>{stats.completed}</strong>
        </div>
        <div className="kpi-card">
          <span>Unpaid Invoices</span>
          <strong>{stats.unpaid}</strong>
        </div>
      </div>

      <div className="portal-tabs" role="tablist" aria-label="Bookings or quotes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          className={tab === 'bookings' ? 'filter-pill active' : 'filter-pill'}
          onClick={() => setTab('bookings')}
        >
          Bookings ({bookings.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'quotes'}
          className={tab === 'quotes' ? 'filter-pill active' : 'filter-pill'}
          onClick={() => setTab('quotes')}
        >
          Quote Requests ({quotes.length})
        </button>
      </div>

      {tab === 'bookings' && (
        <>
          <div className="admin-toolbar">
            <search>
              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Search by invoice #, customer, email, service, or area…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </search>
            <select
              aria-label="Filter bookings by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="muted">Loading bookings…</p>
          ) : filteredBookings.length === 0 ? (
            <div className="empty-state">No bookings match your filters.</div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Bookings management table"
              className="table-wrapper"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Invoice / Client</th>
                    <th>Service &amp; Schedule</th>
                    <th>Source</th>
                    <th>Amount &amp; Payment</th>
                    <th>Job Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((booking) => (
                    <tr key={booking.id}>
                      <th scope="row">
                        <span className="table-primary">
                          {booking.invoice_number || 'Pending INV'}
                        </span>
                        <small className="table-sub">
                          {booking.customer_name} · {booking.phone}
                        </small>
                        <small className="table-sub">{booking.email}</small>
                      </th>
                      <td data-label="Service">
                        <strong>{booking.service_name}</strong>
                        <small className="table-sub">
                          {booking.location} ·{' '}
                          {booking.preferred_date || 'Date TBD'}
                        </small>
                      </td>
                      <td data-label="Source">
                        <span className="pill-neutral">
                          {booking.source_label || booking.source}
                        </span>
                      </td>
                      <td data-label="Payment">
                        <div className="table-stack">
                          <strong>
                            {booking.amount
                              ? formatKES(booking.amount)
                              : 'Needs quote'}
                          </strong>
                          <select
                            aria-label={`Payment status for ${booking.customer_name}`}
                            value={booking.payment_status}
                            onChange={(e) =>
                              handleBookingPatch(
                                booking.id,
                                { payment_status: e.target.value },
                                'Payment status updated.'
                              )
                            }
                          >
                            {PAYMENT_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td data-label="Status">
                        <select
                          aria-label={`Job status for ${booking.customer_name}`}
                          className={`status-select status-${booking.status}`}
                          value={booking.status}
                          onChange={(e) =>
                            handleBookingPatch(
                              booking.id,
                              {
                                status: e.target.value,
                                status_note: `Changed to ${e.target.value}`,
                              },
                              'Booking status updated.'
                            )
                          }
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Actions">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="action-btn"
                            onClick={() => setInvoiceBooking(booking)}
                          >
                            Invoice / Record
                          </button>
                          {booking.amount &&
                            Number(booking.amount) > 0 &&
                            booking.payment_status !== 'paid' && (
                              <button
                                type="button"
                                className="action-btn"
                                onClick={() =>
                                  setPayTarget({
                                    title: `Collect payment — ${booking.customer_name}`,
                                    bookingId: booking.id,
                                    bookingReference: booking.reference,
                                    invoiceNumber: booking.invoice_number,
                                    serviceName: booking.service_name,
                                    amount: booking.amount,
                                    phone: booking.phone,
                                  })
                                }
                              >
                                Collect Pay
                              </button>
                            )}
                          <button
                            type="button"
                            className="action-btn danger"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'booking',
                                id: booking.id,
                                label:
                                  booking.invoice_number || booking.customer_name,
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'quotes' && (
        <div className="quotes-admin-wrap">
          {editingQuote && (
            <form className="admin-card-form" onSubmit={handleQuoteSave}>
              <h3>
                Prepare Quotation — {editingQuote.name} (
                {editingQuote.service_names?.join(', ')})
              </h3>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-q-status`}>Status</label>
                  <select
                    id={`${formId}-q-status`}
                    value={editingQuote.status}
                    onChange={(e) =>
                      setEditingQuote((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                  >
                    {QUOTE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-q-amount`}>
                    Quoted amount (KES)
                  </label>
                  <input
                    id={`${formId}-q-amount`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingQuote.quoted_amount || ''}
                    onChange={(e) =>
                      setEditingQuote((prev) => ({
                        ...prev,
                        quoted_amount: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-q-valid`}>Valid until</label>
                  <input
                    id={`${formId}-q-valid`}
                    type="date"
                    value={editingQuote.valid_until || ''}
                    onChange={(e) =>
                      setEditingQuote((prev) => ({
                        ...prev,
                        valid_until: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-q-terms`}>
                    Quotation terms (visible to customer)
                  </label>
                  <textarea
                    id={`${formId}-q-terms`}
                    rows={3}
                    value={editingQuote.terms || ''}
                    onChange={(e) =>
                      setEditingQuote((prev) => ({
                        ...prev,
                        terms: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-q-notes`}>
                    Internal scoping notes
                  </label>
                  <textarea
                    id={`${formId}-q-notes`}
                    rows={3}
                    value={editingQuote.internal_notes || ''}
                    onChange={(e) =>
                      setEditingQuote((prev) => ({
                        ...prev,
                        internal_notes: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="form-actions-inline">
                <button type="submit" className="button" disabled={busy}>
                  Save quotation
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setEditingQuote(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {quotes.length === 0 ? (
            <div className="empty-state">No quote requests received yet.</div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Quotation requests table"
              className="table-wrapper"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Services &amp; Scope</th>
                    <th>Quoted Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((quote) => (
                    <tr key={quote.id}>
                      <th scope="row">
                        <span className="table-primary">{quote.name}</span>
                        <small className="table-sub">
                          {quote.email} · {quote.phone}
                        </small>
                        <small className="table-sub">{quote.location}</small>
                      </th>
                      <td data-label="Services">
                        <strong>
                          {quote.service_names?.join(', ') || 'Custom'}
                        </strong>
                        <small className="table-sub">
                          {quote.project_details}
                        </small>
                      </td>
                      <td data-label="Quoted Amount">
                        {quote.quoted_amount
                          ? formatKES(quote.quoted_amount)
                          : 'Unpriced'}
                      </td>
                      <td data-label="Status">
                        <span className={`status status-${quote.status}`}>
                          {quote.status_label || quote.status}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="action-btn"
                            onClick={() => setEditingQuote({ ...quote })}
                          >
                            Prepare / Edit
                          </button>
                          <button
                            type="button"
                            className="action-btn danger"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'quote',
                                id: quote.id,
                                label: quote.name,
                              })
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Booking on Behalf of Customer */}
      <dialog
        ref={createDialogRef}
        className="modal-dialog-wide"
        aria-labelledby={`${formId}-create-title`}
        onCancel={(e) => {
          e.preventDefault()
          if (!busyCreate) setShowCreateModal(false)
        }}
      >
        <div className="modal-dialog-body">
          <div className="payment-dialog-head">
            <div>
              <span className="section-kicker">PHONE / WALK-IN RECORD</span>
              <h1 id={`${formId}-create-title`}>
                Create booking on behalf of customer
              </h1>
            </div>
            <button
              type="button"
              className="icon-close-btn"
              aria-label="Close"
              onClick={() => setShowCreateModal(false)}
            >
              ×
            </button>
          </div>

          <form className="admin-form" onSubmit={handleCreateBooking}>
            <div className="field">
              <label htmlFor={`${formId}-pick-cust`}>
                Existing customer (optional — auto-fills details)
              </label>
              <select
                id={`${formId}-pick-cust`}
                value={bookingForm.customer}
                onChange={(e) => handleCustomerPick(e.target.value)}
              >
                <option value="">Walk-in / New phone customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name || c.email} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor={`${formId}-cname`}>Customer name</label>
                <input
                  id={`${formId}-cname`}
                  required
                  value={bookingForm.customer_name}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      customer_name: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-cemail`}>Email address</label>
                <input
                  id={`${formId}-cemail`}
                  type="email"
                  required
                  value={bookingForm.email}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor={`${formId}-cphone`}>Phone number</label>
                <input
                  id={`${formId}-cphone`}
                  required
                  value={bookingForm.phone}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-cservice`}>Service</label>
                <select
                  id={`${formId}-cservice`}
                  required
                  value={bookingForm.service_slug}
                  onChange={(e) => handleServicePick(e.target.value)}
                >
                  <option value="" disabled>
                    Choose service…
                  </option>
                  {services.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor={`${formId}-cloc`}>Location</label>
                <input
                  id={`${formId}-cloc`}
                  required
                  value={bookingForm.location}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-camount`}>
                  Invoice amount (KES)
                </label>
                <input
                  id={`${formId}-camount`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Optional / agreed rate"
                  value={bookingForm.amount}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      amount: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor={`${formId}-csource`}>Booking source</label>
                <select
                  id={`${formId}-csource`}
                  value={bookingForm.source}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      source: e.target.value,
                    }))
                  }
                >
                  {SOURCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`${formId}-cstatus`}>Initial status</label>
                <select
                  id={`${formId}-cstatus`}
                  value={bookingForm.status}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      status: e.target.value,
                    }))
                  }
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor={`${formId}-cpay`}>Payment status</label>
                <select
                  id={`${formId}-cpay`}
                  value={bookingForm.payment_status}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      payment_status: e.target.value,
                    }))
                  }
                >
                  {PAYMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor={`${formId}-cdate`}>Scheduled date</label>
                <input
                  id={`${formId}-cdate`}
                  type="date"
                  value={bookingForm.preferred_date}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      preferred_date: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`${formId}-ctime`}>Preferred time</label>
                <input
                  id={`${formId}-ctime`}
                  placeholder="e.g. 10:00 AM"
                  value={bookingForm.preferred_time}
                  onChange={(e) =>
                    setBookingForm((prev) => ({
                      ...prev,
                      preferred_time: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor={`${formId}-cnotes`}>
                Job details / Staff invoice notes
              </label>
              <textarea
                id={`${formId}-cnotes`}
                rows={3}
                value={bookingForm.staff_notes}
                onChange={(e) =>
                  setBookingForm((prev) => ({
                    ...prev,
                    staff_notes: e.target.value,
                    details: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-actions-inline">
              <button type="submit" className="button" disabled={busyCreate}>
                {busyCreate ? 'Creating record…' : 'Save booking & invoice'}{' '}
                <span>↗</span>
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* Modal: Printable Invoice & Status History */}
      <dialog
        ref={invoiceDialogRef}
        className="modal-dialog-wide"
        aria-labelledby={`${formId}-inv-title`}
        onCancel={(e) => {
          e.preventDefault()
          setInvoiceBooking(null)
        }}
      >
        {invoiceBooking && (
          <div className="modal-dialog-body invoice-sheet">
            <div className="payment-dialog-head">
              <div>
                <img
                  src="/kleanfoam-logo.jpg"
                  alt="Kleanfoam Group"
                  className="invoice-logo"
                />
                <span className="section-kicker">BOOKING RECORD &amp; INVOICE</span>
                <h1 id={`${formId}-inv-title`}>
                  {invoiceBooking.invoice_number || invoiceBooking.reference}
                </h1>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                aria-label="Close invoice"
                onClick={() => setInvoiceBooking(null)}
              >
                ×
              </button>
            </div>

            <div className="invoice-grid">
              <div>
                <small>BILLED TO</small>
                <p>
                  <strong>{invoiceBooking.customer_name}</strong>
                </p>
                <p>{invoiceBooking.email}</p>
                <p>{invoiceBooking.phone}</p>
                <p>{invoiceBooking.location}</p>
              </div>
              <div>
                <small>SERVICE &amp; STATUS</small>
                <p>
                  <strong>{invoiceBooking.service_name}</strong>
                </p>
                <p>
                  Status:{' '}
                  <b>{invoiceBooking.status_label || invoiceBooking.status}</b>
                </p>
                <p>
                  Payment:{' '}
                  <b>
                    {invoiceBooking.payment_status_label ||
                      invoiceBooking.payment_status}
                  </b>
                </p>
                <p>
                  Source: {invoiceBooking.source_label || invoiceBooking.source}
                </p>
              </div>
            </div>

            <div className="invoice-amount-bar">
              <span>Total Invoice Amount</span>
              <strong>
                {invoiceBooking.amount
                  ? formatKES(invoiceBooking.amount)
                  : 'Pending Quote'}
              </strong>
            </div>

            {invoiceBooking.staff_notes && (
              <p className="muted">
                <strong>Staff notes:</strong> {invoiceBooking.staff_notes}
              </p>
            )}

            {invoiceBooking.history?.length > 0 && (
              <div className="invoice-history">
                <h3>Status History</h3>
                <ul>
                  {invoiceBooking.history.map((entry) => (
                    <li key={entry.id}>
                      <b>{entry.status_label || entry.status}</b> —{' '}
                      {entry.note || 'Updated'} (
                      {new Date(entry.created_at).toLocaleString()})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="form-actions-inline no-print">
              <button
                type="button"
                className="button"
                onClick={() => window.print()}
              >
                Print Invoice
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setInvoiceBooking(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm deletion"
        message={`Are you sure you want to delete ${deleteTarget?.label}? This cannot be undone.`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <PaymentModal
        open={Boolean(payTarget)}
        target={payTarget}
        onClose={() => setPayTarget(null)}
        onPaid={() => {
          setPayTarget(null)
          loadAll()
        }}
      />
    </AdminLayout>
  )
}

export default AdminBookings
