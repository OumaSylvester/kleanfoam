import json

from django.utils.text import slugify
from rest_framework import serializers

from .models import Service, ServiceCategory


def _generate_unique_slug(model_cls, base_text, instance=None):
    """Generate a unique slug for a model from base_text."""
    base_slug = slugify(base_text) or 'item'
    candidate = base_slug
    counter = 2
    queryset = model_cls.objects.all()
    if instance is not None:
        queryset = queryset.exclude(pk=instance.pk)
    while queryset.filter(slug=candidate).exists():
        candidate = f'{base_slug}-{counter}'
        counter += 1
    return candidate


class ServiceCategorySerializer(serializers.ModelSerializer):
    """Serializer for service categories with automatic slug generation."""

    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = ServiceCategory
        fields = '__all__'

    def validate(self, attrs):
        if not attrs.get('slug'):
            if self.instance and self.instance.slug:
                attrs['slug'] = self.instance.slug
            elif attrs.get('name'):
                attrs['slug'] = _generate_unique_slug(
                    ServiceCategory,
                    attrs['name'],
                    self.instance,
                )
        return attrs


class ServiceSerializer(serializers.ModelSerializer):
    """Serializer for services supporting JSON and multipart uploads."""

    category_name = serializers.CharField(
        source='category.name',
        read_only=True,
    )
    category_slug = serializers.CharField(
        source='category.slug',
        read_only=True,
    )
    slug = serializers.SlugField(required=False, allow_blank=True)
    benefits = serializers.JSONField(required=False, default=list)

    class Meta:
        model = Service
        fields = '__all__'

    def validate_starting_price(self, value):
        if value == '':
            return None
        return value

    def validate_price_per_kg(self, value):
        if value == '':
            return None
        return value

    def validate_benefits(self, value):
        if value is None or value == '':
            return []
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                if isinstance(parsed, list):
                    return [
                        str(item).strip()
                        for item in parsed
                        if str(item).strip()
                    ]
            except (ValueError, TypeError):
                return [
                    line.strip()
                    for line in value.splitlines()
                    if line.strip()
                ]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        raise serializers.ValidationError('Benefits must be a list of strings.')

    def validate(self, attrs):
        if not attrs.get('slug'):
            if self.instance and self.instance.slug:
                attrs['slug'] = self.instance.slug
            elif attrs.get('name'):
                attrs['slug'] = _generate_unique_slug(
                    Service,
                    attrs['name'],
                    self.instance,
                )
        price_mode = attrs.get(
            'price_mode',
            self.instance.price_mode if self.instance else 'quote',
        )
        if price_mode == 'quote':
            attrs['starting_price'] = None
        return attrs
