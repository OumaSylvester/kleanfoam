import { Link } from 'react-router-dom'

import { useApp } from '../../../context/useApp'
import { buildWhatsAppUrl } from '../../../utils/api'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { settings, whatsappNumber, telNumber } = useApp()
  const whatsappChatUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Hello Kleanfoam Group, I would like to book or inquire about a service.'
  )

  return (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Link className="brand footer-brand" to="/">
            <img
              src="/kleanfoam-logo.jpg"
              alt="Kleanfoam Group — A Higher Standard of Care"
              className="brand-logo brand-logo-footer"
            />
          </Link>
          <p>
            A higher standard of care across laundry services, residential &amp;
            office cleaning, and car wash &amp; car detailing.
          </p>
        </div>

        <div>
          <b>Explore</b>
          <Link to="/services">Our services</Link>
          <Link to="/about">About us</Link>
          <Link to="/service-areas">Service areas</Link>
          <Link to="/blog">Journal &amp; tips</Link>
          <Link to="/review">Client reviews</Link>
        </div>

        <div>
          <b>Get in touch</b>
          <a href={whatsappChatUrl} target="_blank" rel="noreferrer">
            WhatsApp: {whatsappNumber} ↗
          </a>
          <a href={`tel:${telNumber}`}>Call us: {telNumber}</a>
          <Link to="/contact">Send us a message ↗</Link>
          {settings.email && (
            <a href={`mailto:${settings.email}`}>{settings.email}</a>
          )}
          {settings.address && <span>{settings.address}</span>}
        </div>

        <div>
          <b>Customer care</b>
          <Link to="/book">Book a service</Link>
          <Link to="/request-quote">Request a free quote</Link>
          <Link to="/account/login">Customer account</Link>
          <Link to="/contact">Contact support</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {CURRENT_YEAR} Kleanfoam Group. All rights reserved.</span>
        <span>{settings.descriptor}</span>
      </div>
    </footer>
  )
}

export default Footer
