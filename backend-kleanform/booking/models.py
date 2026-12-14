import uuid

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone

from services.models import Service


class Booking(models.Model):
    """Customer booking request or staff-recorded job for a single service."""

    STATUS = [
        ('not_started', 'Not Started'),
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    PAYMENT = [
        ('not_applicable', 'Not applicable'),
        ('unpaid', 'Unpaid'),
        ('paid', 'Paid'),
        ('refunded', 'Refunded'),
    ]
    SOURCE_CHOICES = [
        ('online', 'Online'),
        ('phone', 'Phone Call'),
        ('walk_in', 'Walk-in'),
        ('whatsapp', 'WhatsApp'),
    ]

    reference = models.UUIDField(
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    invoice_number = models.CharField(
        max_length=40,
        unique=True,
        blank=True,
    )
    customer = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='kleanfoam_bookings',
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_bookings',
    )
    customer_name = models.CharField(max_length=160)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    service = models.ForeignKey(
        Service,
        on_delete=models.PROTECT,
        related_name='bookings',
    )
    property_type = models.CharField(max_length=80, blank=True)
    location = models.CharField(max_length=220)
    preferred_date = models.DateField(null=True, blank=True)
    preferred_time = models.CharField(max_length=40, blank=True)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS,
        default='not_started',
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT,
        default='unpaid',
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
    )
    weight_kg = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
    )
    invoice_sent_at = models.DateTimeField(null=True, blank=True)
    source = models.CharField(
        max_length=20,
        choices=SOURCE_CHOICES,
        default='online',
    )
    staff_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            stamp = timezone.now().strftime('%Y%m%d')
            short_ref = str(self.reference).split('-')[0].upper()
            self.invoice_number = f'KF-INV-{stamp}-{short_ref}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.invoice_number or self.reference} - {self.customer_name}'


class BookingStatusHistory(models.Model):
    """Audit trail of status transitions for a booking."""

    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='history',
    )
    status = models.CharField(max_length=20, choices=Booking.STATUS)
    note = models.CharField(max_length=300, blank=True)
    changed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('created_at',)


class QuoteRequest(models.Model):
    """Customer quotation request covering one or more services."""

    STATUS = [
        ('new', 'New'),
        ('review', 'Under Review'),
        ('assessment', 'Site Assessment Required'),
        ('prepared', 'Quotation Prepared'),
        ('sent', 'Sent to Customer'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
        ('expired', 'Expired'),
    ]
    CUSTOMER_TYPE_CHOICES = [
        ('individual', 'Individual'),
        ('business', 'Business'),
    ]

    reference = models.UUIDField(
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    customer = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='kleanfoam_quotes',
    )
    name = models.CharField(max_length=160)
    email = models.EmailField()
    phone = models.CharField(max_length=30)
    customer_type = models.CharField(
        max_length=20,
        choices=CUSTOMER_TYPE_CHOICES,
        default='individual',
    )
    services = models.ManyToManyField(Service, related_name='quote_requests')
    location = models.CharField(max_length=220)
    project_details = models.TextField()
    preferred_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS,
        default='new',
    )
    internal_notes = models.TextField(blank=True)
    quoted_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
    )
    terms = models.TextField(blank=True)
    valid_until = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.reference} - {self.name}'


class PaymentTransaction(models.Model):
    """Tracks M-Pesa STK Push and Paystack card payment attempts."""

    PROVIDER_CHOICES = [
        ('mpesa', 'M-Pesa'),
        ('paystack', 'Paystack Card'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]

    reference = models.UUIDField(
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='transactions',
        null=True,
        blank=True,
    )
    quote = models.ForeignKey(
        QuoteRequest,
        on_delete=models.SET_NULL,
        related_name='transactions',
        null=True,
        blank=True,
    )
    provider = models.CharField(max_length=20, choices=PROVIDER_CHOICES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=10, default='KES')
    phone_number = models.CharField(max_length=30, blank=True)
    email = models.EmailField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
    )
    checkout_request_id = models.CharField(
        max_length=120,
        blank=True,
        db_index=True,
    )
    merchant_request_id = models.CharField(max_length=120, blank=True)
    provider_reference = models.CharField(
        max_length=120,
        blank=True,
        db_index=True,
    )
    result_description = models.CharField(max_length=255, blank=True)
    raw_payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.provider.upper()} {self.amount} {self.currency} ({self.status})'
