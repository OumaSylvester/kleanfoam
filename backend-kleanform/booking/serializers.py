from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from rest_framework import serializers

from services.models import Service
from .models import (
    Booking,
    BookingStatusHistory,
    PaymentTransaction,
    QuoteRequest,
)


class PaymentTransactionSerializer(serializers.ModelSerializer):
    """Serializer for M-Pesa and Paystack payment transactions."""

    provider_label = serializers.CharField(
        source='get_provider_display',
        read_only=True,
    )
    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )
    booking_invoice = serializers.CharField(
        source='booking.invoice_number',
        read_only=True,
    )

    class Meta:
        model = PaymentTransaction
        fields = (
            'id',
            'reference',
            'booking',
            'booking_invoice',
            'quote',
            'provider',
            'provider_label',
            'amount',
            'currency',
            'phone_number',
            'email',
            'status',
            'status_label',
            'checkout_request_id',
            'provider_reference',
            'result_description',
            'created_at',
            'updated_at',
        )
        read_only_fields = fields


class BookingHistorySerializer(serializers.ModelSerializer):
    """Serializer for booking status transition entries."""

    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = BookingStatusHistory
        fields = (
            'id',
            'status',
            'status_label',
            'note',
            'changed_by_name',
            'created_at',
        )

    def get_changed_by_name(self, obj):
        if not obj.changed_by:
            return 'System'
        return obj.changed_by.get_full_name() or obj.changed_by.username


class BookingSerializer(serializers.ModelSerializer):
    """Customer and public serializer for creating and viewing bookings."""

    service_slug = serializers.SlugRelatedField(
        source='service',
        slug_field='slug',
        queryset=Service.objects.filter(is_active=True),
        write_only=True,
    )
    service_name = serializers.CharField(
        source='service.name',
        read_only=True,
    )
    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )
    payment_status_label = serializers.CharField(
        source='get_payment_status_display',
        read_only=True,
    )
    source_label = serializers.CharField(
        source='get_source_display',
        read_only=True,
    )
    history = BookingHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id',
            'reference',
            'invoice_number',
            'customer_name',
            'email',
            'phone',
            'service',
            'service_slug',
            'service_name',
            'property_type',
            'location',
            'preferred_date',
            'preferred_time',
            'details',
            'status',
            'status_label',
            'payment_status',
            'payment_status_label',
            'amount',
            'source',
            'source_label',
            'history',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'reference',
            'invoice_number',
            'service',
            'status',
            'payment_status',
            'amount',
            'source',
            'created_at',
            'updated_at',
        )

    def create(self, validated_data):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['customer'] = request.user
            validated_data['created_by'] = request.user
        validated_data['email'] = validated_data['email'].strip().lower()

        service = validated_data['service']
        if service.price_mode == 'starting' and service.starting_price is not None:
            validated_data['amount'] = service.starting_price

        booking = super().create(validated_data)
        BookingStatusHistory.objects.create(
            booking=booking,
            status=booking.status,
            note='Booking received',
        )

        recipients = [booking.email]
        admin_email = getattr(settings, 'ADMIN_EMAIL', '')
        if admin_email:
            recipients.append(admin_email)
        try:
            send_mail(
                f'Kleanfoam booking received — {booking.invoice_number}',
                (
                    f'Thank you {booking.customer_name}. Your booking request '
                    f'for {booking.service.name} has been received and is '
                    'pending review. This is not an appointment confirmation.'
                ),
                settings.DEFAULT_FROM_EMAIL,
                recipients,
                fail_silently=True,
            )
        except Exception:
            pass
        return booking


class AdminBookingSerializer(serializers.ModelSerializer):
    """Admin serializer allowing creating on behalf of customers and full CRUD."""

    service_slug = serializers.SlugRelatedField(
        source='service',
        slug_field='slug',
        queryset=Service.objects.all(),
        required=False,
    )
    service = serializers.PrimaryKeyRelatedField(
        queryset=Service.objects.all(),
        required=False,
    )
    service_name = serializers.CharField(
        source='service.name',
        read_only=True,
    )
    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )
    payment_status_label = serializers.CharField(
        source='get_payment_status_display',
        read_only=True,
    )
    source_label = serializers.CharField(
        source='get_source_display',
        read_only=True,
    )
    history = BookingHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id',
            'reference',
            'invoice_number',
            'customer',
            'customer_name',
            'email',
            'phone',
            'service',
            'service_slug',
            'service_name',
            'property_type',
            'location',
            'preferred_date',
            'preferred_time',
            'details',
            'status',
            'status_label',
            'payment_status',
            'payment_status_label',
            'amount',
            'source',
            'source_label',
            'staff_notes',
            'history',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'reference', 'invoice_number', 'created_at', 'updated_at')

    def validate_amount(self, value):
        if value == '':
            return None
        return value

    def validate(self, attrs):
        if self.instance is None and not attrs.get('service'):
            raise serializers.ValidationError(
                {'service': 'Please select a service for this booking.'}
            )
        return attrs

    def create(self, validated_data):
        request = self.context.get('request')
        email = validated_data['email'].strip().lower()
        validated_data['email'] = email

        if not validated_data.get('customer'):
            matched_user = User.objects.filter(email__iexact=email).first()
            if matched_user:
                validated_data['customer'] = matched_user

        if request and request.user.is_authenticated:
            validated_data['created_by'] = request.user

        service = validated_data['service']
        if (
            validated_data.get('amount') is None
            and service.price_mode == 'starting'
            and service.starting_price is not None
        ):
            validated_data['amount'] = service.starting_price

        booking = super().create(validated_data)
        BookingStatusHistory.objects.create(
            booking=booking,
            status=booking.status,
            note=f'Created by administrator ({booking.get_source_display()})',
            changed_by=request.user if request and request.user.is_authenticated else None,
        )
        return booking


class QuoteRequestSerializer(serializers.ModelSerializer):
    """Customer and public serializer for quote requests."""

    service_slugs = serializers.SlugRelatedField(
        source='services',
        slug_field='slug',
        many=True,
        queryset=Service.objects.filter(is_active=True),
        write_only=True,
    )
    service_names = serializers.StringRelatedField(
        source='services',
        many=True,
        read_only=True,
    )
    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )

    class Meta:
        model = QuoteRequest
        fields = (
            'id',
            'reference',
            'name',
            'email',
            'phone',
            'customer_type',
            'service_slugs',
            'service_names',
            'location',
            'project_details',
            'preferred_date',
            'status',
            'status_label',
            'quoted_amount',
            'terms',
            'valid_until',
            'created_at',
        )
        read_only_fields = (
            'id',
            'reference',
            'status',
            'quoted_amount',
            'terms',
            'valid_until',
            'created_at',
        )

    def create(self, validated_data):
        services = validated_data.pop('services')
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            validated_data['customer'] = request.user
        validated_data['email'] = validated_data['email'].strip().lower()

        obj = QuoteRequest.objects.create(**validated_data)
        obj.services.set(services)

        recipients = [obj.email]
        admin_email = getattr(settings, 'ADMIN_EMAIL', '')
        if admin_email:
            recipients.append(admin_email)
        try:
            send_mail(
                f'Kleanfoam quote request received — {obj.reference}',
                (
                    f'Thank you {obj.name}. Your quotation request has been '
                    'received. Our team will review the details and contact you.'
                ),
                settings.DEFAULT_FROM_EMAIL,
                recipients,
                fail_silently=True,
            )
        except Exception:
            pass
        return obj


class AdminQuoteRequestSerializer(serializers.ModelSerializer):
    """Admin serializer allowing quotation preparation and status updates."""

    service_slugs = serializers.SlugRelatedField(
        source='services',
        slug_field='slug',
        many=True,
        queryset=Service.objects.all(),
        required=False,
    )
    service_names = serializers.StringRelatedField(
        source='services',
        many=True,
        read_only=True,
    )
    status_label = serializers.CharField(
        source='get_status_display',
        read_only=True,
    )

    class Meta:
        model = QuoteRequest
        fields = (
            'id',
            'reference',
            'customer',
            'name',
            'email',
            'phone',
            'customer_type',
            'services',
            'service_slugs',
            'service_names',
            'location',
            'project_details',
            'preferred_date',
            'status',
            'status_label',
            'internal_notes',
            'quoted_amount',
            'terms',
            'valid_until',
            'created_at',
        )
        read_only_fields = ('id', 'reference', 'created_at')
