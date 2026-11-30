import { Link } from 'react-router-dom'

import { useApp } from '../../../context/useApp'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  const { settings, whatsapp } = useApp()

  return (
    <footer className="footer">
      <div className="footer-main">
        <div>
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark">K</span>
            <span>
              <b>KLEANFOAM</b>
              <small>GROUP · CLEANING · LAUNDRY · AUTO CARE</small>
            </span>
          </Link>
          <p>
            Thoughtful care for the spaces, fabrics and vehicles that matter to
            you.
          </p>
        </div>

        <div>
          <b>Explore</b>
          <Link to="/services">Our services</Link>
          <Link to="/about">About us</Link>
          <Link to="/blog">Journal</Link>
        </div>

        <div>
          <b>Get in touch</b>
          {settings.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}
          {settings.email && (
            <a href={`mailto:${settings.email}`}>{settings.email}</a>
          )}
          {settings.address && <span>{settings.address}</span>}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp us ↗
            </a>
          )}
        </div>

        <div>
          <b>Customer care</b>
          <Link to="/book">Book a service</Link>
          <Link to="/request-quote">Request a quote</Link>
          <Link to="/account/login">Customer account</Link>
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
