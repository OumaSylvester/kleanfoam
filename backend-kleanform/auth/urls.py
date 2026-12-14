from django.conf import settings
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ChangePasswordView,
    CustomerViewSet,
    MeView,
    NotificationViewSet,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    SystemConfigViewSet,
)

router = DefaultRouter()
router.register('customers', CustomerViewSet, basename='customer')
router.register('configs', SystemConfigViewSet, basename='system-config')
router.register('notifications', NotificationViewSet, basename='notification')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('me/', MeView.as_view(), name='auth-me'),
    path(
        'password-reset/',
        PasswordResetRequestView.as_view(),
        name='auth-password-reset',
    ),
    path(
        'password-reset/confirm/',
        PasswordResetConfirmView.as_view(),
        name='auth-password-reset-confirm',
    ),
    path(
        'change-password/',
        ChangePasswordView.as_view(),
        name='auth-change-password',
    ),
    path('', include(router.urls)),
]

if settings.HAS_JWT:
    from rest_framework_simplejwt.views import TokenRefreshView

    from .views import KleanfoamTokenObtainPairView

    urlpatterns += [
        path(
            'token/',
            KleanfoamTokenObtainPairView.as_view(),
            name='token-obtain-pair',
        ),
        path(
            'token/refresh/',
            TokenRefreshView.as_view(),
            name='token-refresh',
        ),
    ]
