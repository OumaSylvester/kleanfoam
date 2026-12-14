from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BusinessSettingsView,
    ContactMessageAdminViewSet,
    ContactMessageView,
    ReviewViewSet,
    ServiceAreaViewSet,
    TestimonialViewSet,
)

router = DefaultRouter()
router.register('service-areas', ServiceAreaViewSet, basename='area')
router.register('testimonials', TestimonialViewSet, basename='testimonial')
router.register('reviews', ReviewViewSet, basename='review')
router.register(
    'contact-messages',
    ContactMessageAdminViewSet,
    basename='contact-message',
)

urlpatterns = [
    path('settings/', BusinessSettingsView.as_view(), name='business-settings'),
    path('contact/', ContactMessageView.as_view(), name='contact-create'),
    path('', include(router.urls)),
]
