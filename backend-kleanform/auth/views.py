from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db.models import Q
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    CustomerProfile,
    Notification,
    SystemConfig,
    get_system_defaults,
)
from .permissions import ADMIN_GROUP_NAME, IsAdminUser, is_admin_user
from .serializers import (
    ChangePasswordSerializer,
    CustomerAdminSerializer,
    MeSerializer,
    NotificationSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    SystemConfigSerializer,
)


class RegisterView(generics.CreateAPIView):
    """Public registration endpoint for creating customer accounts."""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    """Retrieve or update the currently authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)

    def patch(self, request):
        serializer = MeSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PasswordResetRequestView(APIView):
    """Send a password reset link and token to a matching active user email."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            frontend_url = getattr(
                settings,
                'FRONTEND_URL',
                'http://localhost:5173',
            ).rstrip('/')
            reset_url = (
                f'{frontend_url}/account/reset-password?uid={uid}&token={token}'
            )
            message = (
                f'Hello {user.get_full_name() or user.username},\n\n'
                'We received a request to reset your Kleanfoam account password.\n'
                f'Open this link to set a new password:\n{reset_url}\n\n'
                f'Reset UID: {uid}\n'
                f'Reset Token: {token}\n\n'
                'If you did not request this, you can safely ignore this message.'
            )
            send_mail(
                'Reset your Kleanfoam password',
                message,
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )

        return Response(
            {
                'detail': (
                    'If an account with that email exists, password reset '
                    'instructions have been sent.'
                ),
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """Verify uid/token and set a new password."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])
        return Response(
            {'detail': 'Your password has been reset successfully.'},
            status=status.HTTP_200_OK,
        )


class ChangePasswordView(APIView):
    """Allow authenticated users to change their current password."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        return Response(
            {'detail': 'Your password has been updated.'},
            status=status.HTTP_200_OK,
        )


class CustomerViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD API for managing customer and admin accounts."""

    serializer_class = CustomerAdminSerializer
    permission_classes = [IsAdminUser]
    search_fields = (
        'email',
        'username',
        'first_name',
        'last_name',
        'kleanfoam_profile__phone',
        'kleanfoam_profile__address',
    )
    ordering_fields = ('id', 'date_joined', 'email', 'first_name')
    ordering = ('-date_joined',)

    def get_queryset(self):
        queryset = (
            User.objects.select_related('kleanfoam_profile')
            .prefetch_related('groups')
            .order_by('-date_joined')
        )
        role_param = self.request.query_params.get('role')
        is_admin_param = self.request.query_params.get('is_admin')

        want_admin = None
        if role_param in (CustomerProfile.ROLE_ADMIN, CustomerProfile.ROLE_CUSTOMER):
            want_admin = role_param == CustomerProfile.ROLE_ADMIN
        elif is_admin_param in ('true', 'false'):
            want_admin = is_admin_param == 'true'

        admin_q = (
            Q(is_superuser=True)
            | Q(is_staff=True)
            | Q(groups__name=ADMIN_GROUP_NAME)
            | Q(kleanfoam_profile__role=CustomerProfile.ROLE_ADMIN)
            | Q(kleanfoam_profile__is_admin=True)
        )
        if want_admin is True:
            queryset = queryset.filter(admin_q)
        elif want_admin is False:
            queryset = queryset.exclude(admin_q)

        is_active_param = self.request.query_params.get('is_active')
        if is_active_param in ('true', 'false'):
            queryset = queryset.filter(is_active=(is_active_param == 'true'))

        return queryset.distinct()

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.pk == request.user.pk:
            requested_role = request.data.get('role')
            requested_admin = request.data.get('is_admin')
            requested_active = request.data.get('is_active')
            if (
                requested_role == CustomerProfile.ROLE_CUSTOMER
                or requested_admin is False
                or requested_active is False
            ):
                return Response(
                    {
                        'detail': (
                            'You cannot remove your own administrator '
                            'access or deactivate your own account.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.pk == request.user.pk:
            return Response(
                {'detail': 'You cannot delete your own account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class SystemConfigViewSet(viewsets.ModelViewSet):
    """Admin CRUD for Paybill, Account, WhatsApp, Tel, and Review Link configs."""

    queryset = SystemConfig.objects.all()
    serializer_class = SystemConfigSerializer
    filterset_fields = ('name', 'is_default')

    def get_permissions(self):
        if self.action == 'defaults':
            return [permissions.AllowAny()]
        return [IsAdminUser()]

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[permissions.AllowAny],
    )
    def defaults(self, request):
        return Response(get_system_defaults())


class NotificationViewSet(viewsets.ModelViewSet):
    """In-app notifications scoped to customer email/user or admin."""

    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        user = self.request.user
        if is_admin_user(user):
            return Notification.objects.filter(
                Q(for_admin=True)
                | Q(recipient=user)
                | (
                    Q(recipient_email__iexact=user.email)
                    if user.email
                    else Q(pk__isnull=True)
                )
            )
        query = Q(recipient=user)
        if user.email:
            query = query | Q(recipient_email__iexact=user.email)
        return Notification.objects.filter(query, for_admin=False)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=['is_read'])
        return Response(self.get_serializer(notification).data)

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'detail': 'All notifications marked as read.'})


if settings.HAS_JWT:
    from rest_framework_simplejwt.views import TokenObtainPairView

    from .serializers import KleanfoamTokenObtainPairSerializer

    class KleanfoamTokenObtainPairView(TokenObtainPairView):
        """JWT login endpoint returning tokens, role claims, and user details."""

        serializer_class = KleanfoamTokenObtainPairSerializer
