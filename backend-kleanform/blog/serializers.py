from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers

from .models import BlogCategory, BlogPost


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


class BlogCategorySerializer(serializers.ModelSerializer):
    """Serializer for journal categories with automatic slug generation."""

    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = BlogCategory
        fields = '__all__'

    def validate(self, attrs):
        if not attrs.get('slug'):
            if self.instance and self.instance.slug:
                attrs['slug'] = self.instance.slug
            elif attrs.get('name'):
                attrs['slug'] = _generate_unique_slug(
                    BlogCategory,
                    attrs['name'],
                    self.instance,
                )
        return attrs


class BlogPostSerializer(serializers.ModelSerializer):
    """Serializer for journal articles with auto-slug and publish timestamps."""

    category_name = serializers.CharField(
        source='category.name',
        read_only=True,
    )
    author_name = serializers.SerializerMethodField()
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = BlogPost
        fields = (
            'id',
            'title',
            'slug',
            'excerpt',
            'content',
            'category',
            'category_name',
            'author_name',
            'featured_image',
            'status',
            'published_at',
            'meta_title',
            'meta_description',
            'created_at',
        )
        read_only_fields = ('id', 'created_at')

    def get_author_name(self, obj):
        return obj.author.get_full_name() if obj.author else 'Kleanfoam Group'

    def validate(self, attrs):
        if not attrs.get('slug'):
            if self.instance and self.instance.slug:
                attrs['slug'] = self.instance.slug
            elif attrs.get('title'):
                attrs['slug'] = _generate_unique_slug(
                    BlogPost,
                    attrs['title'],
                    self.instance,
                )

        target_status = attrs.get(
            'status',
            self.instance.status if self.instance else 'draft',
        )
        current_published_at = attrs.get(
            'published_at',
            self.instance.published_at if self.instance else None,
        )
        if target_status == 'published' and current_published_at is None:
            attrs['published_at'] = timezone.now()

        return attrs
