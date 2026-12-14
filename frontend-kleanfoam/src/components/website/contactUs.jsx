import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'

export function ContactUs() {
  const { settings, whatsapp, flash } = useApp()
  const formId = useId()
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await apiRequest(URLS.contact, {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setSent(true)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SeoHead
        title="Contact Us"
        description="Get in touch with Kleanfoam Group for laundry, residential & office cleaning, or car wash & detailing inquiries."
        canonicalPath="/contact"
      />
      <ContentPage
        title={
          <>
            Let’s talk about <em>what you need.</em>
          </>
        }
      >
        <p>
          Reach our team using the contact details below or send us a direct
          message and we will get back to you promptly.
        </p>

        {sent ? (
          <p className="success-inline" role="status">
            Thank you. Your message has been received.
          </p>
        ) : (
          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor={`${formId}-name`}>Your name</label>
              <input
                id={`${formId}-name`}
                name="name"
                type="text"
                required
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-email`}>Email address</label>
              <input
                id={`${formId}-email`}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-phone`}>Phone number</label>
              <input
                id={`${formId}-phone`}
                name="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-subject`}>Subject</label>
              <input
                id={`${formId}-subject`}
                name="subject"
                type="text"
                required
                value={form.subject}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-message`}>Message</label>
              <textarea
                id={`${formId}-message`}
                name="message"
                required
                rows={4}
                value={form.message}
                onChange={handleChange}
              />
            </div>

            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Sending…' : 'Send message'} <span>↗</span>
            </button>
          </form>
        )}

        <div className="contact-details">
          {settings.phone && (
            <p>
              Phone: <a href={`tel:${settings.phone}`}>{settings.phone}</a>
            </p>
          )}
          {settings.email && (
            <p>
              Email: <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </p>
          )}
          {settings.address && <p>Address: {settings.address}</p>}
          {whatsapp && (
            <p>
              <a href={whatsapp} target="_blank" rel="noreferrer">
                Continue on WhatsApp ↗
              </a>
            </p>
          )}
        </div>
      </ContentPage>
    </>
  )
}

export default ContactUs
