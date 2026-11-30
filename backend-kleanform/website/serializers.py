from rest_framework import serializers

from .models import (
    BusinessSettings,
    ContactMessage,
    ServiceArea,
    Testimonial,
)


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
    """Serializer for service coverage areas."""

    class Meta:
        model = ServiceArea
        fields = '__all__'


class TestimonialSerializer(serializers.ModelSerializer):
    """Serializer for published customer testimonials."""

    class Meta:
        model = Testimonial
        fields = ('id', 'customer_name', 'quote', 'service_name', 'is_published')


class ContactMessageSerializer(serializers.ModelSerializer):
    """Serializer for inbound contact form submissions."""

    class Meta:
        model = ContactMessage
        fields = (
            'id',
            'name',
            'email',
            'phone',
            'subject',
            'message',
            'is_read',
            'created_at',
        )
        read_only_fields = ('id', 'is_read', 'created_at')
