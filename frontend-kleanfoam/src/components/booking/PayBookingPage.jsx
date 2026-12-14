import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { Button } from '../common/Button'
import { ContentPage } from '../common/RouteGuards'
import { SeoHead } from '../common/SeoHead'
import { PaymentModal } from './PaymentModal'

export function PayBookingPage() {
  const { reference } = useParams()
  const { defaults, flash } = useApp()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [payOpen, setPayOpen] = useState(false)

  const reloadBooking = useCallback(async () => {
    try {
      const data = await apiRequest(URLS.bookingLookup(reference))
      setBooking(data)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setLoading(false)
    }
  }, [reference, flash])

  useEffect(() => {
    let active = true
    apiRequest(URLS.bookingLookup(reference))
      .then((data) => {
        if (active) setBooking(data)
      })
      .catch((err) => {
        if (active) flash(err.message, true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reference, flash])

  if (loading) {
    return (
      <main className="page-main">
        <p className="muted">Loading invoice details…</p>
      </main>
    )
  }

  if (!booking) {
    return (
      <>
        <SeoHead title="Invoice Not Found" noIndex />
        <ContentPage title="Invoice not found">
          <p>We could not find an invoice matching this reference.</p>
          <Button to="/" secondary>
            Return home
          </Button>
        </ContentPage>
      </>
    )
  }

  const isPaid = booking.payment_status === 'paid'

  return (
    <>
      <SeoHead title={`Invoice ${booking.invoice_number}`} noIndex />
      <main className="page-main">
        <div className="invoice-pay-card">
          <div className="section-kicker">KLEANFOAM INVOICE</div>
          <h1>{booking.invoice_number}</h1>
          <p className="muted">
            Prepared for <strong>{booking.customer_name}</strong> (
            {booking.location})
          </p>

          <div className="invoice-pay-grid">
            <div>
              <small>SERVICE</small>
              <strong>{booking.service_name}</strong>
              {booking.weight_kg && (
                <p className="muted">Measured weight: {booking.weight_kg} kg</p>
              )}
            </div>
            <div>
              <small>AMOUNT DUE</small>
              <strong>
                {booking.amount ? formatKES(booking.amount) : 'Pending quote'}
              </strong>
              <p>
                Payment status:{' '}
                <span className={`pay-badge pay-${booking.payment_status}`}>
                  {booking.payment_status_label || booking.payment_status}
                </span>
              </p>
            </div>
          </div>

          {!isPaid && booking.amount && Number(booking.amount) > 0 && (
            <>
              <div className="paybill-manual-box">
                <b>Alternative: M-Pesa Paybill</b>
                <p>
                  Paybill: <strong>{defaults.paybill}</strong> · Account:{' '}
                  <strong>{defaults.acc}</strong> · Amount:{' '}
                  <strong>{formatKES(booking.amount)}</strong>
                </p>
              </div>
              <div className="detail-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setPayOpen(true)}
                >
                  Pay {formatKES(booking.amount)} (M-Pesa or Card){' '}
                  <span>↗</span>
                </button>
                <Button to={`/review?booking=${booking.reference}`} secondary>
                  Leave a Review
                </Button>
              </div>
            </>
          )}

          {isPaid && (
            <div className="success-state">
              <div className="success-icon">✓</div>
              <h2>This invoice is paid in full.</h2>
              <p>Thank you for choosing Kleanfoam Group.</p>
              <Button to={`/review?booking=${booking.reference}`}>
                Rate our service ↗
              </Button>
            </div>
          )}
        </div>
      </main>

      <PaymentModal
        open={payOpen}
        target={{
          title: 'Pay Kleanfoam Invoice',
          bookingId: booking.id,
          bookingReference: booking.reference,
          invoiceNumber: booking.invoice_number,
          serviceName: booking.service_name,
          amount: booking.amount,
          phone: booking.phone,
        }}
        onClose={() => setPayOpen(false)}
        onPaid={() => {
          setPayOpen(false)
          reloadBooking()
        }}
      />
    </>
  )
}

export default PayBookingPage
