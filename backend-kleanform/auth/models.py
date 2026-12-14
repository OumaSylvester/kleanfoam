from django.contrib.auth.models import User
from django.db import models, transaction


class CustomerProfile(models.Model):
    """Stores Kleanfoam-specific profile, contact, and role metadata."""

    ROLE_CUSTOMER = 'customer'
    ROLE_ADMIN = 'admin'
    ROLE_CHOICES = [
        (ROLE_CUSTOMER, 'Customer'),
        (ROLE_ADMIN, 'Administrator'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='kleanfoam_profile',
    )
    phone = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=255, blank=True)
    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default=ROLE_CUSTOMER,
    )
    is_admin = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.get_full_name() or self.user.username


class SystemConfig(models.Model):
    """Admin-managed payment and contact defaults (Paybill, Acc, WhatsApp, Tel)."""

    NAME_PAYBILL = 'Paybill'
    NAME_ACC = 'Acc'
    NAME_WHATSAPP = 'Whatsapp Number'
    NAME_TEL = 'Tel Number'
    NAME_GOOGLE_REVIEW = 'Google Review Link'

    NAME_CHOICES = [
        (NAME_PAYBILL, 'Paybill'),
        (NAME_ACC, 'Acc'),
        (NAME_WHATSAPP, 'Whatsapp Number'),
        (NAME_TEL, 'Tel Number'),
        (NAME_GOOGLE_REVIEW, 'Google Review Link'),
    ]

    name = models.CharField(max_length=50, choices=NAME_CHOICES)
    value = models.CharField(max_length=500)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('name', '-is_default', '-updated_at')

    def save(self, *args, **kwargs):
        with transaction.atomic():
            super().save(*args, **kwargs)
            if self.is_default:
                SystemConfig.objects.filter(name=self.name).exclude(
                    pk=self.pk
                ).update(is_default=False)

    def __str__(self):
        suffix = ' (Default)' if self.is_default else ''
        return f'{self.name}: {self.value}{suffix}'


def get_system_defaults():
    """Return active default business configs with safe fallbacks."""
    defaults = {
        'paybill': '247247',
        'acc': '312536',
        'whatsapp_number': '+254739870214',
        'tel_number': '0739870214',
        'google_review_link': 'https://www.google.com/search?q=Kleanfoam+Group+reviews',
    }
    key_map = {
        SystemConfig.NAME_PAYBILL: 'paybill',
        SystemConfig.NAME_ACC: 'acc',
        SystemConfig.NAME_WHATSAPP: 'whatsapp_number',
        SystemConfig.NAME_TEL: 'tel_number',
        SystemConfig.NAME_GOOGLE_REVIEW: 'google_review_link',
    }
    for cfg in SystemConfig.objects.filter(is_default=True):
        mapped = key_map.get(cfg.name)
        if mapped and cfg.value:
            defaults[mapped] = cfg.value
    return defaults


class Notification(models.Model):
    """In-app notifications belonging to customers or administrators."""

    TYPE_CHOICES = [
        ('invoice', 'Invoice'),
        ('booking', 'Booking Update'),
        ('review', 'Review Request'),
        ('message', 'Message Reply'),
        ('system', 'System'),
    ]

    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='notifications',
    )
    recipient_email = models.EmailField(blank=True, db_index=True)
    for_admin = models.BooleanField(default=False)
    title = models.CharField(max_length=160)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        default='system',
    )
    action_url = models.CharField(max_length=255, blank=True)
    action_label = models.CharField(max_length=60, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        target = (
            self.recipient.email
            if self.recipient
            else self.recipient_email or ('Admins' if self.for_admin else 'All')
        )
        return f'{self.title} -> {target}'


def create_notification(
    title,
    message,
    notification_type='system',
    user=None,
    email='',
    for_admin=False,
    action_url='',
    action_label='',
):
    """Create a persistent in-app notification matching user and/or email."""
    normalized_email = (email or '').strip().lower()
    if user is None and normalized_email and not for_admin:
        user = User.objects.filter(email__iexact=normalized_email).first()
    return Notification.objects.create(
        recipient=user,
        recipient_email=normalized_email,
        for_admin=for_admin,
        title=title[:160],
        message=message,
        notification_type=notification_type,
        action_url=action_url[:255],
        action_label=action_label[:60],
    )
