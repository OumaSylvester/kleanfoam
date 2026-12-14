from rest_framework import serializers

from .models import (
    BusinessSettings,
    ContactMessage,
    Review,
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
