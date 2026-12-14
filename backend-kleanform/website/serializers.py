from django.utils.text import slugify
from rest_framework import serializers

from .models import (
    BusinessSettings,
    ContactMessage,
    Review,
    ServiceArea,
    Testimonial,
)


def _unique_area_slug(name, instance=None):
    base = slugify(name) or 'area'
    candidate = base
    counter = 2
    qs = ServiceArea.objects.all()
    if instance is not None:
        qs = qs.exclude(pk=instance.pk)
    while qs.filter(slug=candidate).exists():
        candidate = f'{base}-{counter}'
        counter += 1
    return candidate


class BusinessSettingsSerializer(serializers.ModelSerializer):
    """Serializer for public and admin business settings."""

    class Meta:
        model = BusinessSettings
        fields = (
            'company_name',
            'descriptor',
            'tagline',
            'email',
            'phone',
            'whatsapp_number',
            'address',
            'business_hours',
            'facebook_url',
            'instagram_url',
            'tiktok_url',
        )


class ServiceAreaSerializer(serializers.ModelSerializer):
    """Serializer for service coverage areas with auto-generated slug."""

    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = ServiceArea
        fields = '__all__'

    def validate(self, attrs):
        if not attrs.get('slug'):
            if self.instance and self.instance.slug:
                attrs['slug'] = self.instance.slug
            elif attrs.get('name'):
                attrs['slug'] = _unique_area_slug(attrs['name'], self.instance)
        return attrs


class TestimonialSerializer(serializers.ModelSerializer):
    """Serializer for published customer testimonials."""

    class Meta:
        model = Testimonial
        fields = ('id', 'customer_name', 'quote', 'service_name', 'is_published')


class ReviewSerializer(serializers.ModelSerializer):
    """Serializer for 1-to-5 star client reviews."""

    service_display = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = (
            'id',
            'customer',
            'customer_name',
            'service',
            'service_name',
            'service_display',
            'rating',
            'comment',
            'show_to_customers',
            'created_at',
        )
        read_only_fields = ('id', 'customer', 'created_at')

    def get_service_display(self, obj):
        if obj.service:
            return obj.service.name
        return obj.service_name

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value


class ContactMessageSerializer(serializers.ModelSerializer):
    """Serializer for inbound contact form submissions and admin replies."""

    replied_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ContactMessage
        fields = (
            'id',
            'name',
            'email',
            'phone',
            'subject',
            'message',
            'admin_reply',
            'replied_at',
            'replied_by_name',
            'is_read',
            'created_at',
        )
        read_only_fields = (
            'id',
            'admin_reply',
            'replied_at',
            'replied_by_name',
            'created_at',
        )

    def get_replied_by_name(self, obj):
        if not obj.replied_by:
            return ''
        return obj.replied_by.get_full_name() or obj.replied_by.username
