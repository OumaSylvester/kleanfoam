from rest_framework import serializers

from .models import BlogCategory, BlogPost


class BlogCategorySerializer(serializers.ModelSerializer):
    """Serializer for journal categories."""

    class Meta:
        model = BlogCategory
        fields = '__all__'


class BlogPostSerializer(serializers.ModelSerializer):
    """Serializer for journal articles."""

    category_name = serializers.CharField(
        source='category.name',
        read_only=True,
    )
    author_name = serializers.SerializerMethodField()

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
        )

    def get_author_name(self, obj):
        return obj.author.get_full_name() if obj.author else 'Kleanfoam Group'
