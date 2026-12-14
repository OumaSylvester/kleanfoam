from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BookingViewSet,
    MpesaCallbackView,
    MpesaStatusView,
    MpesaStkPushView,
    PaymentTransactionViewSet,
    PaystackInitializeView,
    PaystackVerifyView,
    PaystackWebhookView,
    QuoteRequestViewSet,
)

router = DefaultRouter()
router.register('bookings', BookingViewSet, basename='booking')
router.register('quotes', QuoteRequestViewSet, basename='quote')
router.register('payments/transactions', PaymentTransactionViewSet, basename='payment-transaction')

urlpatterns = [
    path(
        'payments/mpesa/stk-push/',
        MpesaStkPushView.as_view(),
        name='mpesa-stk-push',
    ),
    path(
        'payments/mpesa/callback/',
        MpesaCallbackView.as_view(),
        name='mpesa-callback',
    ),
    path(
        'payments/mpesa/status/<uuid:reference>/',
        MpesaStatusView.as_view(),
        name='mpesa-status',
    ),
    path(
        'payments/paystack/initialize/',
        PaystackInitializeView.as_view(),
        name='paystack-initialize',
    ),
    path(
        'payments/paystack/verify/',
        PaystackVerifyView.as_view(),
        name='paystack-verify',
    ),
    path(
        'payments/paystack/webhook/',
        PaystackWebhookView.as_view(),
        name='paystack-webhook',
    ),
    path('', include(router.urls)),
]
