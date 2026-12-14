import json
import uuid

from django.conf import settings
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from auth.permissions import IsAdminUser, is_admin_user
from .models import (
    Booking,
    BookingStatusHistory,
    PaymentTransaction,
    QuoteRequest,
)
from .payments import (
    PaymentGatewayError,
    initialize_paystack_payment,
    initiate_mpesa_stk_push,
    mark_transaction_paid,
    mpesa_is_configured,
    query_mpesa_stk_status,
    verify_paystack_payment,
    verify_paystack_signature,
)
from .serializers import (
    AdminBookingSerializer,
    AdminQuoteRequestSerializer,
    BookingHistorySerializer,
    BookingSerializer,
    PaymentTransactionSerializer,
    QuoteRequestSerializer,
)


def _find_transaction_by_ref(ref):
    """Safely look up a PaymentTransaction by provider_reference or UUID reference."""
    query = Q(provider_reference=ref)
    try:
        parsed_uuid = uuid.UUID(str(ref))
    except ValueError:
        parsed_uuid = None
    if parsed_uuid is not None:
        query = query | Q(reference=parsed_uuid)
    return PaymentTransaction.objects.filter(query).first()


def _resolve_payable_target(request):
    """Resolve booking/quote target and enforce owner, email, admin, or reference proof."""
    booking_id = request.data.get('booking_id')
    quote_id = request.data.get('quote_id')
    booking_reference = str(request.data.get('booking_reference') or '').strip()
    quote_reference = str(request.data.get('quote_reference') or '').strip()

    user = request.user
    is_admin = is_admin_user(user)

    if booking_id or booking_reference:
        if booking_id:
            booking = get_object_or_404(Booking, pk=booking_id)
        else:
            booking = get_object_or_404(Booking, reference=booking_reference)

        has_access = is_admin or (
            booking_reference and str(booking.reference) == booking_reference
        )
        if not has_access and user.is_authenticated:
            has_access = (
                booking.customer_id == user.id
                or (user.email and booking.email.lower() == user.email.lower())
            )
        if not has_access:
            raise PaymentGatewayError(
                'You do not have permission to pay for this booking.',
                status_code=403,
            )

        amount = request.data.get('amount') if is_admin else None
        resolved_amount = amount or booking.amount or booking.service.starting_price
        if not resolved_amount or float(resolved_amount) <= 0:
            raise PaymentGatewayError(
                'This booking requires a scoped amount before payment can be processed.',
                status_code=400,
            )
        return {
            'booking': booking,
            'quote': None,
            'amount': resolved_amount,
            'email': booking.email,
            'phone': request.data.get('phone_number') or booking.phone,
            'account_reference': booking.invoice_number or str(booking.reference),
            'description': booking.service.name,
        }

    if quote_id or quote_reference:
        if quote_id:
            quote = get_object_or_404(QuoteRequest, pk=quote_id)
        else:
            quote = get_object_or_404(QuoteRequest, reference=quote_reference)

        has_access = is_admin or (
            quote_reference and str(quote.reference) == quote_reference
        )
        if not has_access and user.is_authenticated:
            has_access = (
                quote.customer_id == user.id
                or (user.email and quote.email.lower() == user.email.lower())
            )
        if not has_access:
            raise PaymentGatewayError(
                'You do not have permission to pay for this quotation.',
                status_code=403,
            )
        if not quote.quoted_amount or float(quote.quoted_amount) <= 0:
            raise PaymentGatewayError(
                'This quotation does not have a quoted amount yet.',
                status_code=400,
            )
        return {
            'booking': None,
            'quote': quote,
            'amount': quote.quoted_amount,
            'email': quote.email,
            'phone': request.data.get('phone_number') or quote.phone,
            'account_reference': str(quote.reference)[:12],
            'description': 'Kleanfoam Quote',
        }

    raise PaymentGatewayError(
        'Provide a booking or quotation reference to pay for.',
        status_code=400,
    )


class BookingViewSet(viewsets.ModelViewSet):
    """Booking endpoint scoped to owner email for customers and full CRUD for admins."""

    throttle_classes = [AnonRateThrottle]
    search_fields = (
        'reference',
        'invoice_number',
        'customer_name',
        'email',
        'phone',
        'location',
        'service__name',
    )
    filterset_fields = ('status', 'payment_status', 'source', 'service__slug')

    def get_serializer_class(self):
        if is_admin_user(self.request.user):
            return AdminBookingSerializer
        return BookingSerializer

    def get_queryset(self):
        queryset = Booking.objects.select_related(
            'service',
            'customer',
            'created_by',
        ).prefetch_related('history')
        user = self.request.user

        if is_admin_user(user):
            return queryset
        if not user.is_authenticated:
            return queryset.none()
        if user.email:
            return queryset.filter(
                Q(customer=user) | Q(email__iexact=user.email)
            )
        return queryset.filter(customer=user)

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        if is_admin_user(self.request.user):
            return [IsAdminUser()]
        if self.action in ('list', 'retrieve', 'history'):
            return [permissions.IsAuthenticated()]
        return [IsAdminUser()]

    def perform_update(self, serializer):
        previous_status = serializer.instance.status
        booking = serializer.save()
        if booking.status != previous_status:
            BookingStatusHistory.objects.create(
                booking=booking,
                status=booking.status,
                note=self.request.data.get(
                    'status_note',
                    'Updated by administrator',
                ),
                changed_by=self.request.user,
            )

    @action(
        detail=True,
        methods=['get'],
        permission_classes=[permissions.IsAuthenticated],
    )
    def history(self, request, pk=None):
        booking = self.get_object()
        serializer = BookingHistorySerializer(booking.history.all(), many=True)
        return Response(serializer.data)

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[IsAdminUser],
    )
    def update_status(self, request, pk=None):
        booking = self.get_object()
        new_status = request.data.get('status')
        if new_status not in dict(Booking.STATUS):
            return Response(
                {'detail': 'Invalid status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = new_status
        booking.save(update_fields=['status', 'updated_at'])
        BookingStatusHistory.objects.create(
            booking=booking,
            status=new_status,
            note=request.data.get('note', ''),
            changed_by=request.user,
        )
        return Response(self.get_serializer(booking).data)


class QuoteRequestViewSet(viewsets.ModelViewSet):
    """Quote endpoint scoped to owner email for customers and full CRUD for admins."""

    throttle_classes = [AnonRateThrottle]
    search_fields = ('reference', 'name', 'email', 'phone', 'location')
    filterset_fields = ('status', 'customer_type')

    def get_serializer_class(self):
        if is_admin_user(self.request.user) and self.action != 'create':
            return AdminQuoteRequestSerializer
        return QuoteRequestSerializer

    def get_queryset(self):
        queryset = QuoteRequest.objects.prefetch_related('services')
        user = self.request.user

        if is_admin_user(user):
            return queryset
        if not user.is_authenticated:
            return queryset.none()
        if user.email:
            return queryset.filter(
                Q(customer=user) | Q(email__iexact=user.email)
            )
        return queryset.filter(customer=user)

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        if is_admin_user(self.request.user):
            return [IsAdminUser()]
        if self.action in ('list', 'retrieve', 'respond'):
            return [permissions.IsAuthenticated()]
        return [IsAdminUser()]

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[permissions.IsAuthenticated],
    )
    def respond(self, request, pk=None):
        quote = self.get_object()
        decision = request.data.get('decision')
        if decision not in ('accepted', 'declined'):
            return Response(
                {'detail': 'Decision must be accepted or declined.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quote.status not in ('prepared', 'sent'):
            return Response(
                {'detail': 'This quotation is not ready for a response.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        quote.status = decision
        quote.save(update_fields=['status'])
        return Response(self.get_serializer(quote).data)


class PaymentTransactionViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only payment history scoped to owner email or admin."""

    serializer_class = PaymentTransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = PaymentTransaction.objects.select_related('booking', 'quote')
        user = self.request.user
        if is_admin_user(user):
            return queryset
        if user.email:
            return queryset.filter(
                Q(booking__customer=user)
                | Q(booking__email__iexact=user.email)
                | Q(email__iexact=user.email)
            )
        return queryset.filter(booking__customer=user)


class MpesaStkPushView(APIView):
    """Initiate an M-Pesa STK Push prompt for a booking or quotation."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        try:
            target = _resolve_payable_target(request)
            tx = PaymentTransaction.objects.create(
                booking=target['booking'],
                quote=target['quote'],
                provider='mpesa',
                amount=target['amount'],
                currency='KES',
                phone_number=target['phone'],
                email=target['email'],
            )
            gateway_result = initiate_mpesa_stk_push(
                tx,
                account_reference=target['account_reference'],
                description=target['description'],
            )
            return Response(
                {
                    'transaction': PaymentTransactionSerializer(tx).data,
                    **gateway_result,
                },
                status=status.HTTP_201_CREATED,
            )
        except PaymentGatewayError as exc:
            return Response(
                {'detail': str(exc)},
                status=exc.status_code,
            )


class MpesaCallbackView(APIView):
    """Safaricom Daraja STK Push callback webhook."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        stk = (request.data.get('Body') or {}).get('stkCallback') or {}
        checkout_id = stk.get('CheckoutRequestID', '')
        if not checkout_id:
            return Response({'ResultCode': 0, 'ResultDesc': 'Ignored'})

        tx = PaymentTransaction.objects.filter(
            checkout_request_id=checkout_id
        ).first()
        if not tx:
            return Response({'ResultCode': 0, 'ResultDesc': 'Accepted'})

        result_code = stk.get('ResultCode')
        result_desc = stk.get('ResultDesc', '')
        if str(result_code) == '0':
            items = (stk.get('CallbackMetadata') or {}).get('Item') or []
            receipt = ''
            for item in items:
                if item.get('Name') == 'MpesaReceiptNumber':
                    receipt = str(item.get('Value') or '')
                    break
            mark_transaction_paid(
                tx,
                provider_ref=receipt or checkout_id,
                payload=request.data,
                note=f'M-Pesa payment confirmed ({receipt or result_desc})',
            )
        else:
            tx.status = 'cancelled' if str(result_code) == '1032' else 'failed'
            tx.result_description = result_desc[:255]
            tx.raw_payload = request.data
            tx.save()

        return Response({'ResultCode': 0, 'ResultDesc': 'Accepted'})


class MpesaStatusView(APIView):
    """Check or simulate-confirm an M-Pesa STK Push transaction."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, reference):
        tx = get_object_or_404(PaymentTransaction, reference=reference)
        if tx.status == 'pending' and mpesa_is_configured():
            try:
                tx = query_mpesa_stk_status(tx)
            except PaymentGatewayError:
                pass
        return Response(PaymentTransactionSerializer(tx).data)

    def post(self, request, reference):
        tx = get_object_or_404(PaymentTransaction, reference=reference)
        if not settings.DEBUG or mpesa_is_configured():
            return Response(
                {'detail': 'Manual confirmation is only available in dev sandbox mode.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        receipt = f'DEV{str(tx.reference).split("-")[0].upper()}'
        mark_transaction_paid(
            tx,
            provider_ref=receipt,
            note=f'M-Pesa sandbox payment confirmed ({receipt})',
        )
        return Response(PaymentTransactionSerializer(tx).data)


class PaystackInitializeView(APIView):
    """Initialize a Paystack card payment for a booking or quotation."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        try:
            target = _resolve_payable_target(request)
            tx = PaymentTransaction.objects.create(
                booking=target['booking'],
                quote=target['quote'],
                provider='paystack',
                amount=target['amount'],
                currency='KES',
                email=target['email'],
                phone_number=target['phone'],
            )
            gateway_result = initialize_paystack_payment(
                tx,
                callback_url=request.data.get('callback_url'),
            )
            return Response(
                {
                    'transaction': PaymentTransactionSerializer(tx).data,
                    **gateway_result,
                },
                status=status.HTTP_201_CREATED,
            )
        except PaymentGatewayError as exc:
            return Response(
                {'detail': str(exc)},
                status=exc.status_code,
            )


class PaystackVerifyView(APIView):
    """Verify a Paystack card payment by transaction reference."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        reference = (
            request.query_params.get('reference')
            or request.query_params.get('trxref')
            or ''
        ).strip()
        if not reference:
            return Response(
                {'detail': 'Payment reference is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        tx = _find_transaction_by_ref(reference)
        if not tx:
            return Response(
                {'detail': 'Transaction not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        try:
            tx = verify_paystack_payment(tx)
        except PaymentGatewayError as exc:
            return Response({'detail': str(exc)}, status=exc.status_code)
        return Response(PaymentTransactionSerializer(tx).data)


class PaystackWebhookView(APIView):
    """Paystack webhook handler validating HMAC-SHA512 signature."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        signature = request.headers.get('X-Paystack-Signature', '')
        if not verify_paystack_signature(request.body, signature):
            return Response(
                {'detail': 'Invalid Paystack signature.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            payload = json.loads(request.body.decode('utf-8'))
        except ValueError:
            return Response({'detail': 'Invalid JSON.'}, status=400)

        if payload.get('event') == 'charge.success':
            data = payload.get('data') or {}
            ref = data.get('reference', '')
            tx = _find_transaction_by_ref(ref)
            if tx:
                mark_transaction_paid(
                    tx,
                    provider_ref=ref,
                    payload=payload,
                    note='Paystack card payment confirmed via webhook.',
                )
        return Response({'status': 'ok'})
