import { useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest, buildWhatsAppUrl, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { Button } from '../common/Button'
import { SeoHead } from '../common/SeoHead'
import { PaymentModal } from './PaymentModal'

const TODAY = new Date().toISOString().slice(0, 10)

export function BookingForm({ quote = false }) {
  const { services, user, whatsappNumber, whatsapp, flash } = useApp()
  const [searchParams] = useSearchParams()
  const formId = useId()
  const initialService = searchParams.get('service') || ''

  const [form, setForm] = useState(() => ({
    customer_name: user?.full_name || '',
    name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    service_slug: initialService,
    service_slugs: [],
    location: user?.address || '',
    preferred_date: '',
    preferred_time: '',
    property_type: '',
    customer_type: 'individual',
    details: '',
    project_details: '',
  }))
  const [busy, setBusy] = useState(false)
  const [createdRecord, setCreatedRecord] = useState(null)
  const [payModalOpen, setPayModalOpen] = useState(false)

  const selectedService = services.find((s) => s.slug === form.service_slug)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = quote
        ? {
            name: form.name,
            email: form.email,
            phone: form.phone,
            customer_type: form.customer_type,
            service_slugs: form.service_slugs,
            location: form.location,
            project_details: form.project_details,
            preferred_date: form.preferred_date || null,
          }
        : {
            customer_name: form.customer_name,
            email: form.email,
            phone: form.phone,
            service_slug: form.service_slug,
            location: form.location,
            preferred_date: form.preferred_date || null,
            preferred_time: form.preferred_time,
            property_type: form.property_type,
            details: form.details,
          }
      const data = await apiRequest(quote ? URLS.quotes : URLS.bookings, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setCreatedRecord(data)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SeoHead
        title={quote ? 'Request a Quote' : 'Book a Service'}
        description={
          quote
            ? 'Request a custom Kleanfoam Group quotation for services that require on-site scoping.'
            : 'Book Kleanfoam laundry, residential & office cleaning, or car wash & detailing online.'
        }
        canonicalPath={quote ? '/request-quote' : '/book'}
      />

      <main className="form-page">
        <div className="form-intro">
          <div className="section-kicker">
            {quote ? 'REQUEST A QUOTE' : 'BOOKING REQUEST'} / KLEANFOAM GROUP
          </div>
          <h1>
            {quote ? 'Let’s scope your project.' : 'Let’s find the right care.'}
          </h1>
          <p>
            {quote
              ? 'For spaces, offices, or bespoke vehicle packages that need inspection before pricing, share your details and our team will prepare a tailored quote.'
              : 'Tell us what you need and when. Our team reviews your request, confirms scheduling, and keeps you updated from Not Started to Completed.'}
          </p>
          <div className="whatsapp-book-box">
            <a
              className="button whatsapp-cta-btn"
              href={buildWhatsAppUrl(
                whatsappNumber,
                selectedService
                  ? `Hello Kleanfoam Group, I would like to book ${selectedService.name}.`
                  : 'Hello Kleanfoam Group, I would like to book a service.'
              )}
              target="_blank"
              rel="noreferrer"
            >
              Book via WhatsApp ↗
            </a>
            <small>Prefer chatting? Message us on {whatsappNumber}</small>
          </div>
          <div className="form-aside">
            <b>Good to know</b>
            <p>
              {quote
                ? 'You can review, accept, or decline your prepared quotation directly from your customer account.'
                : 'For priced services, you can pay right after submitting using M-Pesa Express, Paybill, or Card, or pay later from your dashboard.'}
            </p>
          </div>
        </div>

        <div className="form-panel">
          {createdRecord ? (
            <div className="success-state">
              <div className="success-icon">✓</div>
              <div className="section-kicker">REQUEST RECEIVED</div>
              <h2>Thank you. We have your request.</h2>
              <p>
                {quote ? 'Quotation reference:' : 'Invoice / Booking number:'}
              </p>
              <strong className="reference">
                {createdRecord.invoice_number || createdRecord.reference}
              </strong>
              <p>
                Status:{' '}
                <b>{createdRecord.status_label || createdRecord.status}</b>
                {createdRecord.amount &&
                  ` · Total: ${formatKES(createdRecord.amount)}`}
              </p>

              <div className="success-actions">
                {!quote &&
                  createdRecord.amount &&
                  Number(createdRecord.amount) > 0 &&
                  createdRecord.payment_status !== 'paid' && (
                    <button
                      type="button"
                      className="button"
                      onClick={() => setPayModalOpen(true)}
                    >
                      Pay {formatKES(createdRecord.amount)} via M-Pesa or Card{' '}
                      <span>↗</span>
                    </button>
                  )}

                {whatsapp && (
                  <a
                    className="button button-outline"
                    href={`${whatsapp}?text=${encodeURIComponent(
                      `Hello Kleanfoam, I submitted request ${
                        createdRecord.invoice_number || createdRecord.reference
                      }. Please let me know the next steps.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Continue on WhatsApp ↗
                  </a>
                )}

                {user ? (
                  <Button to="/account/dashboard" secondary>
                    View in My Account
                  </Button>
                ) : (
                  <Button to="/" secondary>
                    Return home
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-name`}>
                    {quote ? 'Full name' : 'Your name'}
                  </label>
                  <input
                    id={`${formId}-name`}
                    required
                    type="text"
                    name={quote ? 'name' : 'customer_name'}
                    autoComplete="name"
                    value={quote ? form.name : form.customer_name}
                    onChange={handleChange}
                  />
                </div>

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
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-phone`}>Phone number</label>
                  <input
                    id={`${formId}-phone`}
                    required
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="e.g. 0712345678"
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>

                {quote ? (
                  <div className="field">
                    <label htmlFor={`${formId}-ctype`}>Customer type</label>
                    <select
                      id={`${formId}-ctype`}
                      name="customer_type"
                      value={form.customer_type}
                      onChange={handleChange}
                    >
                      <option value="individual">Individual</option>
                      <option value="business">Business</option>
                    </select>
                  </div>
                ) : (
                  <div className="field">
                    <label htmlFor={`${formId}-prop`}>
                      Property / vehicle type
                    </label>
                    <input
                      id={`${formId}-prop`}
                      type="text"
                      name="property_type"
                      placeholder="e.g. 3-bedroom apartment, office, SUV"
                      value={form.property_type}
                      onChange={handleChange}
                    />
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor={`${formId}-service`}>
                  {quote
                    ? 'Services required (hold Ctrl/Cmd to select multiple)'
                    : 'Service required'}
                </label>
                <select
                  id={`${formId}-service`}
                  required
                  name={quote ? 'service_slugs' : 'service_slug'}
                  multiple={quote}
                  value={quote ? form.service_slugs : form.service_slug}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      [quote ? 'service_slugs' : 'service_slug']: quote
                        ? Array.from(
                            event.target.selectedOptions,
                            (option) => option.value
                          )
                        : event.target.value,
                    }))
                  }
                >
                  {!quote && (
                    <option value="" disabled>
                      Choose a service
                    </option>
                  )}
                  {services
                    .filter((service) => service.is_active !== false)
                    .map((service) => (
                      <option key={service.id} value={service.slug}>
                        {service.name}
                        {service.price_mode === 'starting' &&
                        service.starting_price
                          ? ` (From ${formatKES(service.starting_price)})`
                          : ' (Quote)'}
                      </option>
                    ))}
                </select>
                {!quote && selectedService && (
                  <span className="field-hint">
                    {selectedService.price_mode === 'starting' &&
                    selectedService.starting_price
                      ? `Estimated starting rate: ${formatKES(
                          selectedService.starting_price
                        )}`
                      : 'This service is scoped before final pricing is confirmed.'}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor={`${formId}-location`}>Location / area</label>
                <input
                  id={`${formId}-location`}
                  required
                  type="text"
                  name="location"
                  placeholder="Where is the service required?"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-date`}>Preferred date</label>
                  <input
                    id={`${formId}-date`}
                    type="date"
                    name="preferred_date"
                    min={TODAY}
                    value={form.preferred_date}
                    onChange={handleChange}
                  />
                </div>

                {!quote && (
                  <div className="field">
                    <label htmlFor={`${formId}-time`}>Preferred time</label>
                    <select
                      id={`${formId}-time`}
                      name="preferred_time"
                      value={form.preferred_time}
                      onChange={handleChange}
                    >
                      <option value="">Flexible</option>
                      <option value="Morning">Morning (8am – 12pm)</option>
                      <option value="Afternoon">Afternoon (12pm – 4pm)</option>
                      <option value="Evening">Evening (4pm – 7pm)</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor={`${formId}-details`}>
                  {quote ? 'Project description' : 'Additional details'}
                </label>
                <textarea
                  id={`${formId}-details`}
                  required
                  name={quote ? 'project_details' : 'details'}
                  rows={4}
                  placeholder="Tell us a little more about what you need…"
                  value={quote ? form.project_details : form.details}
                  onChange={handleChange}
                />
              </div>

              <button
                type="submit"
                className="button submit-button"
                disabled={busy}
              >
                {busy
                  ? 'Sending request…'
                  : quote
                    ? 'Send quote request'
                    : 'Submit booking request'}{' '}
                <span>↗</span>
              </button>

              <small className="privacy-note">
                Your information is used solely to process your booking or
                quotation.
              </small>
            </form>
          )}
        </div>
      </main>

      <PaymentModal
        open={payModalOpen}
        target={
          createdRecord
            ? {
                title: 'Pay for your booking',
                bookingId: createdRecord.id,
                bookingReference: createdRecord.reference,
                invoiceNumber: createdRecord.invoice_number,
                serviceName: createdRecord.service_name,
                amount: createdRecord.amount,
                phone: createdRecord.phone,
              }
            : null
        }
        onClose={() => setPayModalOpen(false)}
        onPaid={() => {
          setCreatedRecord((prev) =>
            prev ? { ...prev, payment_status: 'paid' } : prev
          )
          setPayModalOpen(false)
        }}
      />
    </>
  )
}

export default BookingForm
