from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers

from .models import CustomerProfile, Notification, SystemConfig
from .permissions import get_user_role, is_admin_user, sync_user_role


class SystemConfigSerializer(serializers.ModelSerializer):
    """Serializer for Paybill, Account, WhatsApp, Tel, and Google Review configs."""

    class Meta:
        model = SystemConfig
        fields = (
            'id',
            'name',
            'value',
            'is_default',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class NotificationSerializer(serializers.ModelSerializer):
    """Serializer for customer and admin in-app notifications."""

    class Meta:
        model = Notification
        fields = (
            'id',
            'recipient',
            'recipient_email',
            'for_admin',
            'title',
            'message',
            'notification_type',
            'action_url',
            'action_label',
            'is_read',
            'created_at',
        )
        read_only_fields = (
            'id',
            'recipient',
            'recipient_email',
            'for_admin',
            'title',
            'message',
            'notification_type',
            'action_url',
            'action_label',
            'created_at',
        )


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for public customer self-registration."""

    password = serializers.CharField(write_only=True, min_length=8)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)
    address = serializers.CharField(write_only=True, required=False, allow_blank=True)
    full_name = serializers.CharField(write_only=True)
    username = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = (
            'id',
            'email',
            'username',
            'full_name',
            'phone',
            'address',
            'password',
        )

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError(
                'An account with this email already exists.'
            )
        return normalized

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        full_name = validated_data.pop('full_name').strip()
        phone = validated_data.pop('phone', '').strip()
        address = validated_data.pop('address', '').strip()
        password = validated_data.pop('password')
        email = validated_data['email'].lower()
        username = (validated_data.get('username') or email).strip().lower()

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=full_name,
            is_staff=False,
            is_superuser=False,
        )
        profile = sync_user_role(user, CustomerProfile.ROLE_CUSTOMER)
        profile.phone = phone
        profile.address = address
        profile.save(update_fields=['phone', 'address'])
        user.kleanfoam_profile = profile
        return user


class MeSerializer(serializers.ModelSerializer):
    """Serializer for reading and updating the authenticated user's profile."""

    full_name = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    role = serializers.SerializerMethodField()
    is_admin = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'full_name',
            'phone',
            'address',
            'role',
            'is_admin',
            'date_joined',
        )
        read_only_fields = ('id', 'username', 'role', 'is_admin', 'date_joined')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['full_name'] = instance.get_full_name()
        profile = getattr(instance, 'kleanfoam_profile', None)
        data['phone'] = profile.phone if profile else ''
        data['address'] = profile.address if profile else ''
        return data

    def get_role(self, obj):
        return get_user_role(obj)

    def get_is_admin(self, obj):
        return is_admin_user(obj)

    def validate_email(self, value):
        normalized = value.strip().lower()
        qs = User.objects.filter(email__iexact=normalized)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'An account with this email already exists.'
            )
        return normalized

    def update(self, instance, validated_data):
        full_name = validated_data.pop('full_name', None)
        phone = validated_data.pop('phone', None)
        address = validated_data.pop('address', None)
        email = validated_data.pop('email', None)

        if full_name is not None:
            instance.first_name = full_name.strip()
            instance.last_name = ''
        if email is not None:
            instance.email = email
        instance.save()

        if phone is not None or address is not None:
            profile, _ = CustomerProfile.objects.get_or_create(user=instance)
            updated_fields = []
            if phone is not None:
                profile.phone = phone.strip()
                updated_fields.append('phone')
            if address is not None:
                profile.address = address.strip()
                updated_fields.append('address')
            profile.save(update_fields=updated_fields)
            instance.kleanfoam_profile = profile

        return instance


class CustomerAdminSerializer(serializers.ModelSerializer):
    """Admin serializer for full CRUD management of customer and admin accounts."""

    full_name = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        min_length=8,
    )
    role = serializers.ChoiceField(
        choices=CustomerProfile.ROLE_CHOICES,
        required=False,
    )
    is_admin = serializers.BooleanField(required=False)
    username = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'full_name',
            'phone',
            'address',
            'password',
            'role',
            'is_admin',
            'is_active',
            'date_joined',
        )
        read_only_fields = ('id', 'date_joined')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['full_name'] = instance.get_full_name()
        profile = getattr(instance, 'kleanfoam_profile', None)
        data['phone'] = profile.phone if profile else ''
        data['address'] = profile.address if profile else ''
        data['role'] = get_user_role(instance)
        data['is_admin'] = is_admin_user(instance)
        return data

    def validate_email(self, value):
        normalized = value.strip().lower()
        if not normalized:
            raise serializers.ValidationError('Email address is required.')
        qs = User.objects.filter(email__iexact=normalized)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'An account with this email already exists.'
            )
        return normalized

    def validate(self, attrs):
        if self.instance is None and not attrs.get('password'):
            raise serializers.ValidationError(
                {'password': 'A password of at least 8 characters is required.'}
            )
        if attrs.get('password'):
            validate_password(attrs['password'], self.instance)
        return attrs

    def _resolve_target_role(self, validated_data, default_role):
        role = validated_data.pop('role', None)
        is_admin_flag = validated_data.pop('is_admin', None)
        if role is not None:
            return role
        if is_admin_flag is not None:
            return (
                CustomerProfile.ROLE_ADMIN
                if is_admin_flag
                else CustomerProfile.ROLE_CUSTOMER
            )
        return default_role

    def create(self, validated_data):
        full_name = validated_data.pop('full_name', '').strip()
        phone = validated_data.pop('phone', '').strip()
        address = validated_data.pop('address', '').strip()
        target_role = self._resolve_target_role(
            validated_data,
            CustomerProfile.ROLE_CUSTOMER,
        )
        password = validated_data.pop('password')
        email = validated_data['email'].lower()
        username = (validated_data.get('username') or email).strip().lower()
        is_active = validated_data.get('is_active', True)

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=full_name,
            is_staff=(target_role == CustomerProfile.ROLE_ADMIN),
            is_active=is_active,
        )
        profile = sync_user_role(user, target_role)
        profile.phone = phone
        profile.address = address
        profile.save(update_fields=['phone', 'address'])
        user.kleanfoam_profile = profile
        return user

    def update(self, instance, validated_data):
        full_name = validated_data.pop('full_name', None)
        phone = validated_data.pop('phone', None)
        address = validated_data.pop('address', None)
        current_role = get_user_role(instance)
        target_role = self._resolve_target_role(validated_data, current_role)
        password = validated_data.pop('password', None)

        if 'email' in validated_data:
            instance.email = validated_data['email'].lower()
        if validated_data.get('username'):
            instance.username = validated_data['username'].strip().lower()
        if 'is_active' in validated_data:
            instance.is_active = validated_data['is_active']
        if full_name is not None:
            instance.first_name = full_name.strip()
            instance.last_name = ''
        if password:
            instance.set_password(password)
        instance.save()

        profile = sync_user_role(instance, target_role)
        updated_fields = []
        if phone is not None:
            profile.phone = phone.strip()
            updated_fields.append('phone')
        if address is not None:
            profile.address = address.strip()
            updated_fields.append('address')
        if updated_fields:
            profile.save(update_fields=updated_fields)
        instance.kleanfoam_profile = profile

        return instance


class PasswordResetRequestSerializer(serializers.Serializer):
    """Validates an email address when requesting a password reset link."""

    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Validates uid, token, and new password to complete password reset."""

    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
    )

    def validate(self, attrs):
        confirm_password = attrs.get('confirm_password')
        if confirm_password and attrs['new_password'] != confirm_password:
            raise serializers.ValidationError(
                {'confirm_password': 'Passwords do not match.'}
            )

        try:
            uid = force_str(urlsafe_base64_decode(attrs['uid']))
            user = User.objects.get(pk=uid, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError(
                {'uid': 'Invalid password reset link.'}
            )

        if not default_token_generator.check_token(user, attrs['token']):
            raise serializers.ValidationError(
                {'token': 'Invalid or expired password reset token.'}
            )

        validate_password(attrs['new_password'], user)
        attrs['user'] = user
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    """Validates current and new passwords for an authenticated user."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context['request'].user)
        return value


if settings.HAS_JWT:
    from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

    class KleanfoamTokenObtainPairSerializer(TokenObtainPairSerializer):
        """JWT serializer supporting email login, role claims, and user details."""

        @classmethod
        def get_token(cls, user):
            token = super().get_token(user)
            token['role'] = get_user_role(user)
            token['is_admin'] = is_admin_user(user)
            return token

        def validate(self, attrs):
            username_field = self.username_field
            login_identifier = attrs.get(username_field, '').strip()
            if login_identifier:
                user_by_email = User.objects.filter(
                    email__iexact=login_identifier
                ).first()
                if user_by_email:
                    attrs[username_field] = user_by_email.username

            data = super().validate(attrs)
            data['user'] = MeSerializer(self.user).data
            return data
