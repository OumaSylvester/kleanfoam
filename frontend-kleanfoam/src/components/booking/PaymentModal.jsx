import { useEffect, useId, useRef, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'

export function PaymentModal({
  open,
  target,
  onClose,
  onPaid,
}) {
  const { defaults, flash } = useApp()
  const dialogRef = useRef(null)
  const titleId = useId()
  const formId = useId()

  const [provider, setProvider] = useState('mpesa')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [txResult, setTxResult] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      setProvider('mpesa')
      setPhone(target?.phone || '')
      setTxResult(null)
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, target])

  if (!target) {
    return <dialog ref={dialogRef} aria-labelledby={titleId} />
  }

  const handleMpesaPay = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        booking_id: target.bookingId,
        booking_reference: target.bookingReference,
        quote_id: target.quoteId,
        quote_reference: target.quoteReference,
        phone_number: phone,
      }
      const data = await apiRequest(URLS.mpesaStkPush, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setTxResult({
        type: 'mpesa',
        ...data,
      })
      flash(
        data.customer_message ||
          'M-Pesa STK Push sent! Check your phone and enter your M-Pesa PIN.'
      )
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleCheckMpesaStatus = async () => {
    if (!txResult?.transaction?.reference) return
    setBusy(true)
    try {
      const updated = await apiRequest(
        URLS.mpesaStatus(txResult.transaction.reference)
      )
      setTxResult((prev) => ({ ...prev, transaction: updated }))
      if (updated.status === 'success') {
        flash('M-Pesa payment confirmed!')
        onPaid?.(updated)
      } else {
        flash(
          updated.result_description ||
            `Payment status: ${updated.status_label || updated.status}`
        )
      }
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleSimulateMpesaConfirm = async () => {
    if (!txResult?.transaction?.reference) return
    setBusy(true)
    try {
      const updated = await apiRequest(
        URLS.mpesaStatus(txResult.transaction.reference),
        { method: 'POST' }
      )
      setTxResult((prev) => ({ ...prev, transaction: updated }))
      flash('M-Pesa sandbox payment confirmed!')
      onPaid?.(updated)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleCardPay = async () => {
    setBusy(true)
    try {
      const payload = {
        booking_id: target.bookingId,
        booking_reference: target.bookingReference,
        quote_id: target.quoteId,
        quote_reference: target.quoteReference,
        callback_url: `${window.location.origin}/account/dashboard`,
      }
      const data = await apiRequest(URLS.paystackInitialize, {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      if (data.authorization_url) {
        window.location.assign(data.authorization_url)
        return
      }

      setTxResult({
        type: 'card',
        ...data,
      })
      flash('Card checkout initialized in sandbox mode.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyCard = async () => {
    const ref = txResult?.reference || txResult?.transaction?.reference
    if (!ref) return
    setBusy(true)
    try {
      const updated = await apiRequest(URLS.paystackVerify(ref))
      setTxResult((prev) => ({ ...prev, transaction: updated }))
      if (updated.status === 'success') {
        flash('Card payment confirmed!')
        onPaid?.(updated)
      }
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="payment-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose?.()
      }}
    >
      <div className="payment-dialog-body">
        <div className="payment-dialog-head">
          <div>
            <span className="section-kicker">SECURE PAYMENT</span>
            <h1 id={titleId}>{target.title || 'Complete payment'}</h1>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Close payment dialog"
            disabled={busy}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="payment-summary-box">
          <div>
            <small>{target.invoiceNumber || 'Booking Reference'}</small>
            <strong>{target.serviceName}</strong>
          </div>
          <div className="payment-amount">
            <small>Amount due</small>
            <strong>{formatKES(target.amount)}</strong>
          </div>
        </div>

        <div
          className="payment-method-tabs"
          role="tablist"
          aria-label="Payment method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={provider === 'mpesa'}
            className={provider === 'mpesa' ? 'method-tab active' : 'method-tab'}
            onClick={() => {
              setProvider('mpesa')
              setTxResult(null)
            }}
          >
            <span className="method-badge">Recommended</span>
            <strong>M-Pesa Express (STK Push)</strong>
            <small>Instant prompt to your phone</small>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={provider === 'card'}
            className={provider === 'card' ? 'method-tab active' : 'method-tab'}
            onClick={() => {
              setProvider('card')
              setTxResult(null)
            }}
          >
            <span className="method-badge secondary">Card</span>
            <strong>Card Payment</strong>
            <small>Pay securely with Visa or Mastercard</small>
          </button>
        </div>

        {provider === 'mpesa' ? (
          <div className="payment-panel">
            <form onSubmit={handleMpesaPay}>
              <div className="field">
                <label htmlFor={`${formId}-mpesa-phone`}>
                  M-Pesa phone number
                </label>
                <span className="field-hint">
                  Enter your Safaricom number (e.g. 0712345678)
                </span>
                <input
                  id={`${formId}-mpesa-phone`}
                  type="tel"
                  name="phone_number"
                  required
                  autoComplete="tel"
                  placeholder="0712345678"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>

              <button
                type="submit"
                className="button submit-button"
                disabled={busy}
              >
                {busy
                  ? 'Sending STK Push…'
                  : `Pay ${formatKES(target.amount)} via M-Pesa`}{' '}
                <span>↗</span>
              </button>
            </form>

            <div className="paybill-manual-box">
              <b>Prefer paying manually via M-Pesa?</b>
              <p>
                Paybill: <strong>{defaults.paybill}</strong> · Account:{' '}
                <strong>{defaults.acc}</strong> · Amount:{' '}
                <strong>{formatKES(target.amount)}</strong>
              </p>
            </div>

            {txResult?.type === 'mpesa' && (
              <div className="payment-status-box" role="status">
                <p>
                  <strong>Status:</strong>{' '}
                  {txResult.transaction?.status_label ||
                    txResult.transaction?.status}
                </p>
                <p className="muted">
                  {txResult.transaction?.result_description ||
                    txResult.customer_message}
                </p>
                {txResult.transaction?.provider_reference && (
                  <p>
                    <strong>Receipt:</strong>{' '}
                    {txResult.transaction.provider_reference}
                  </p>
                )}
                <div className="payment-status-actions">
                  {txResult.transaction?.status !== 'success' && (
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={busy}
                      onClick={handleCheckMpesaStatus}
                    >
                      Verify payment status
                    </button>
                  )}
                  {txResult.simulated &&
                    txResult.transaction?.status !== 'success' && (
                      <button
                        type="button"
                        className="button"
                        disabled={busy}
                        onClick={handleSimulateMpesaConfirm}
                      >
                        Simulate M-Pesa PIN Confirm (Sandbox)
                      </button>
                    )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="payment-panel">
            <p className="muted">
              You will be directed to our encrypted card checkout to pay{' '}
              <strong>{formatKES(target.amount)}</strong> using Visa or
              Mastercard.
            </p>
            <button
              type="button"
              className="button submit-button"
              disabled={busy}
              onClick={handleCardPay}
            >
              {busy
                ? 'Connecting to card checkout…'
                : `Pay ${formatKES(target.amount)} with Card`}{' '}
              <span>↗</span>
            </button>

            {txResult?.type === 'card' && (
              <div className="payment-status-box" role="status">
                <p>
                  <strong>Status:</strong>{' '}
                  {txResult.transaction?.status_label ||
                    txResult.transaction?.status}
                </p>
                <p className="muted">
                  {txResult.transaction?.result_description}
                </p>
                {txResult.simulated &&
                  txResult.transaction?.status !== 'success' && (
                    <button
                      type="button"
                      className="button"
                      disabled={busy}
                      onClick={handleVerifyCard}
                    >
                      Complete Card Sandbox Payment
                    </button>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}

export default PaymentModal
