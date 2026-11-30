from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BookingViewSet,
    QuoteRequestViewSet,

)

router = DefaultRouter()
router.register('bookings', BookingViewSet, basename='booking')
router.register('quotes', QuoteRequestViewSet, basename='quote')

urlpatterns = [
    path('', include(router.urls)),
]
