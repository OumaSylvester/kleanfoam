import base64
from datetime import datetime
import hashlib
import hmac
import json
import re
from urllib import error as urllib_error
from urllib import request as urllib_request

from django.conf import settings

from auth.models import get_system_defaults
from .models import BookingStatusHistory


class PaymentGatewayError(Exception):
    """Raised when an upstream payment gateway call fails or is misconfigured."""

    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.status_code = status_code


def normalize_kenyan_phone(phone):
    """Normalize Kenyan phone inputs (07..., 01..., +254...) into 254XXXXXXXXX."""
    digits = re.sub(r'\D', '', str(phone or ''))
    if digits.startswith('0') and len(digits) == 10:
        digits = '254' + digits[1:]
    elif len(digits) == 9 and digits[0] in ('7', '1'):
        digits = '254' + digits
    if not re.fullmatch(r'254[17]\d{8}', digits):
        raise PaymentGatewayError(
            'Enter a valid Kenyan M-Pesa phone number (e.g. 0712345678 or 254712345678).',
            status_code=400,
        )
    return digits


def _http_json(url, method='GET', payload=None, headers=None, timeout=20):
    """Execute a JSON HTTP request using Python stdlib urllib."""
    body = json.dumps(payload).encode('utf-8') if payload is not None else None
    req_headers = {'Accept': 'application/json'}
    if payload is not None:
        req_headers['Content-Type'] = 'application/json'
    if headers:
        req_headers.update(headers)

    req = urllib_request.Request(
        url,
        data=body,
        headers=req_headers,
        method=method,
    )
    try:
        with urllib_request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode('utf-8')
            return json.loads(raw) if raw else {}
    except urllib_error.HTTPError as exc:
        raw = exc.read().decode('utf-8', errors='replace')
        try:
            err_data = json.loads(raw)
            msg = (
                err_data.get('errorMessage')
                or err_data.get('message')
                or raw
            )
        except ValueError:
            msg = raw or str(exc)
        raise PaymentGatewayError(msg, status_code=502) from exc
    except urllib_error.URLError as exc:
        raise PaymentGatewayError(
            f'Payment gateway unreachable: {exc.reason}',
            status_code=502,
        ) from exc


def mark_transaction_paid(transaction, provider_ref='', payload=None, note=''):
    """Mark a PaymentTransaction as paid and update linked booking/quote."""
    transaction.status = 'success'
    if provider_ref:
        transaction.provider_reference = provider_ref
    if note:
        transaction.result_description = note[:255]
    if payload is not None:
        transaction.raw_payload = payload
    transaction.save()

    if transaction.booking_id:
        booking = transaction.booking
        if booking.payment_status != 'paid':
            booking.payment_status = 'paid'
            booking.save(update_fields=['payment_status', 'updated_at'])
            BookingStatusHistory.objects.create(
                booking=booking,
                status=booking.status,
                note=(
                    note
                    or f'{transaction.get_provider_display()} payment confirmed ({provider_ref or transaction.reference})'
                ),
            )


def _mpesa_base_url():
    if getattr(settings, 'MPESA_ENV', 'sandbox') == 'production':
        return 'https://api.safaricom.co.ke'
    return 'https://sandbox.safaricom.co.ke'


def mpesa_is_configured():
    return bool(
        getattr(settings, 'MPESA_CONSUMER_KEY', '')
        and getattr(settings, 'MPESA_CONSUMER_SECRET', '')
        and getattr(settings, 'MPESA_PASSKEY', '')
        and getattr(settings, 'MPESA_SHORTCODE', '')
    )


def _get_mpesa_token():
    credentials = (
        f'{settings.MPESA_CONSUMER_KEY}:{settings.MPESA_CONSUMER_SECRET}'
    ).encode('utf-8')
    encoded = base64.b64encode(credentials).decode('ascii')
    url = (
        f'{_mpesa_base_url()}/oauth/v1/generate'
        '?grant_type=client_credentials'
    )
    data = _http_json(
        url,
        method='GET',
        headers={'Authorization': f'Basic {encoded}'},
    )
    token = data.get('access_token')
    if not token:
        raise PaymentGatewayError('Failed to obtain M-Pesa OAuth token.', 502)
    return token


def initiate_mpesa_stk_push(transaction, account_reference, description):
    """Trigger Daraja STK Push using default Paybill & Account from SystemConfig."""
    phone = normalize_kenyan_phone(transaction.phone_number)
    transaction.phone_number = phone
    defaults = get_system_defaults()
    paybill = defaults.get('paybill') or settings.MPESA_SHORTCODE
    default_acc = defaults.get('acc') or str(account_reference)[:12]

    if not mpesa_is_configured():
        if not settings.DEBUG:
            raise PaymentGatewayError(
                'M-Pesa credentials are not configured on the server.',
                status_code=503,
            )
        demo_checkout_id = f'ws_CO_DEMO_{str(transaction.reference).replace("-", "")[:16]}'
        transaction.checkout_request_id = demo_checkout_id
        transaction.merchant_request_id = f'MR_DEMO_{transaction.id}'
        transaction.result_description = (
            f'M-Pesa STK Push sent to {phone} for Paybill {paybill} '
            f'Account {default_acc} (sandbox simulation).'
        )
        transaction.save()
        return {
            'simulated': True,
            'paybill': paybill,
            'account': default_acc,
            'checkout_request_id': demo_checkout_id,
            'customer_message': transaction.result_description,
        }

    token = _get_mpesa_token()
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    raw_password = (
        f'{paybill}{settings.MPESA_PASSKEY}{timestamp}'
    ).encode('utf-8')
    password = base64.b64encode(raw_password).decode('ascii')

    payload = {
        'BusinessShortCode': paybill,
        'Password': password,
        'Timestamp': timestamp,
        'TransactionType': 'CustomerPayBillOnline',
        'Amount': max(1, int(round(float(transaction.amount)))),
        'PartyA': phone,
        'PartyB': paybill,
        'PhoneNumber': phone,
        'CallBackURL': settings.MPESA_CALLBACK_URL,
        'AccountReference': str(default_acc)[:12],
        'TransactionDesc': str(description)[:13],
    }
    resp = _http_json(
        f'{_mpesa_base_url()}/mpesa/stkpush/v1/processrequest',
        method='POST',
        payload=payload,
        headers={'Authorization': f'Bearer {token}'},
    )
    transaction.checkout_request_id = resp.get('CheckoutRequestID', '')
    transaction.merchant_request_id = resp.get('MerchantRequestID', '')
    transaction.result_description = resp.get(
        'CustomerMessage',
        f'STK Push sent to {phone} (Paybill {paybill}, Acc {default_acc}).',
    )
    transaction.raw_payload = resp
    transaction.save()
    return {
        'simulated': False,
        'paybill': paybill,
        'account': default_acc,
        'checkout_request_id': transaction.checkout_request_id,
        'customer_message': transaction.result_description,
    }


def query_mpesa_stk_status(transaction):
    """Query Daraja STK Push status when live credentials are active."""
    if not mpesa_is_configured():
        return transaction

    if not transaction.checkout_request_id:
        return transaction

    token = _get_mpesa_token()
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    raw_password = (
        f'{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}'
    ).encode('utf-8')
    password = base64.b64encode(raw_password).decode('ascii')

    resp = _http_json(
        f'{_mpesa_base_url()}/mpesa/stkpushquery/v1/query',
        method='POST',
        payload={
            'BusinessShortCode': settings.MPESA_SHORTCODE,
            'Password': password,
            'Timestamp': timestamp,
            'CheckoutRequestID': transaction.checkout_request_id,
        },
        headers={'Authorization': f'Bearer {token}'},
    )
    result_code = str(resp.get('ResultCode', ''))
    if result_code == '0':
        mark_transaction_paid(
            transaction,
            provider_ref=transaction.checkout_request_id,
            payload=resp,
            note=resp.get('ResultDesc', 'M-Pesa payment confirmed.'),
        )
    elif result_code and result_code not in ('', 'None'):
        transaction.status = 'failed'
        transaction.result_description = resp.get(
            'ResultDesc',
            'M-Pesa transaction did not complete.',
        )
        transaction.raw_payload = resp
        transaction.save()
    return transaction


def paystack_is_configured():
    return bool(getattr(settings, 'PAYSTACK_SECRET_KEY', ''))


def initialize_paystack_payment(transaction, callback_url=None):
    """Initialize a Paystack transaction or sandbox simulation in DEBUG mode."""
    if not paystack_is_configured():
        if not settings.DEBUG:
            raise PaymentGatewayError(
                'Paystack secret key is not configured on the server.',
                status_code=503,
            )
        transaction.provider_reference = f'PSK-DEMO-{str(transaction.reference)[:12].upper()}'
        transaction.result_description = (
            'Paystack simulated in development mode. Set PAYSTACK_SECRET_KEY '
            'for live card checkout.'
        )
        transaction.save()
        return {
            'simulated': True,
            'reference': str(transaction.reference),
            'authorization_url': '',
            'public_key': getattr(settings, 'PAYSTACK_PUBLIC_KEY', ''),
        }

    resp = _http_json(
        'https://api.paystack.co/transaction/initialize',
        method='POST',
        payload={
            'email': transaction.email,
            'amount': max(100, int(round(float(transaction.amount) * 100))),
            'currency': transaction.currency or 'KES',
            'reference': str(transaction.reference),
            'callback_url': callback_url or settings.PAYSTACK_CALLBACK_URL,
            'metadata': {
                'booking_id': transaction.booking_id,
                'quote_id': transaction.quote_id,
            },
        },
        headers={
            'Authorization': f'Bearer {settings.PAYSTACK_SECRET_KEY}',
        },
    )
    data = resp.get('data') or {}
    transaction.provider_reference = data.get(
        'reference',
        str(transaction.reference),
    )
    transaction.raw_payload = resp
    transaction.save()
    return {
        'simulated': False,
        'reference': transaction.provider_reference,
        'authorization_url': data.get('authorization_url', ''),
        'access_code': data.get('access_code', ''),
        'public_key': getattr(settings, 'PAYSTACK_PUBLIC_KEY', ''),
    }


def verify_paystack_payment(transaction):
    """Verify a Paystack transaction against Paystack REST API."""
    if not paystack_is_configured():
        if not settings.DEBUG:
            raise PaymentGatewayError(
                'Paystack secret key is not configured on the server.',
                status_code=503,
            )
        mark_transaction_paid(
            transaction,
            provider_ref=transaction.provider_reference or str(transaction.reference),
            note='Paystack demo card payment verified in development mode.',
        )
        return transaction

    ref = transaction.provider_reference or str(transaction.reference)
    resp = _http_json(
        f'https://api.paystack.co/transaction/verify/{ref}',
        method='GET',
        headers={
            'Authorization': f'Bearer {settings.PAYSTACK_SECRET_KEY}',
        },
    )
    data = resp.get('data') or {}
    if data.get('status') == 'success':
        mark_transaction_paid(
            transaction,
            provider_ref=data.get('reference', ref),
            payload=resp,
            note='Paystack card payment verified.',
        )
    else:
        transaction.status = 'failed'
        transaction.result_description = (
            data.get('gateway_response')
            or resp.get('message')
            or 'Payment not completed.'
        )
        transaction.raw_payload = resp
        transaction.save()
    return transaction


def verify_paystack_signature(raw_body, signature_header):
    """Validate Paystack webhook HMAC-SHA512 signature."""
    secret = getattr(settings, 'PAYSTACK_SECRET_KEY', '')
    if not secret or not signature_header:
        return False
    digest = hmac.new(
        secret.encode('utf-8'),
        raw_body,
        hashlib.sha512,
    ).hexdigest()
    return hmac.compare_digest(digest, signature_header)
