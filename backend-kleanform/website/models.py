from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from services.models import Service


class BusinessSettings(models.Model):
    """Singleton-style business contact and social configuration."""

    company_name = models.CharField(
        max_length=160,
        default='Kleanfoam Group',
    )
    descriptor = models.CharField(
        max_length=180,
        default='Laundry · Residential & Office Cleaning · Car Wash & Detailing',
    )
    tagline = models.CharField(
        max_length=180,
        blank=True,
        default='A Higher Standard of Care',
    )
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    whatsapp_number = models.CharField(max_length=40, blank=True)
    address = models.CharField(max_length=220, blank=True)
    business_hours = models.TextField(blank=True)
    facebook_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    tiktok_url = models.URLField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.company_name


class ServiceArea(models.Model):
    """Geographical location where Kleanfoam operates."""

    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ('name',)

    def __str__(self):
        return self.name


class Testimonial(models.Model):
    """Customer quote published on the public website."""

    customer_name = models.CharField(max_length=120)
    quote = models.TextField()
    service_name = models.CharField(max_length=120, blank=True)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.customer_name


class Review(models.Model):
    """Client review rated out of 5 with admin visibility toggle."""

    customer = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='kleanfoam_reviews',
    )
    customer_name = models.CharField(max_length=120)
    service = models.ForeignKey(
        Service,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviews',
    )
    service_name = models.CharField(max_length=120, blank=True)
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    comment = models.TextField()
    show_to_customers = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def save(self, *args, **kwargs):
        if self.service and not self.service_name:
            self.service_name = self.service.name
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.customer_name} ({self.rating}/5)'


class ContactMessage(models.Model):
    """Inbound inquiry submitted from the contact form."""

    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    subject = models.CharField(max_length=180, blank=True)
    message = models.TextField()
    admin_reply = models.TextField(blank=True)
    replied_at = models.DateTimeField(null=True, blank=True)
    replied_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='replied_contact_messages',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f'{self.name}: {self.subject}'
