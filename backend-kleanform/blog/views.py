from rest_framework import viewsets,permissions
from .models import BlogCategory,BlogPost
from .serializers import BlogCategorySerializer,BlogPostSerializer
class BlogCategoryViewSet(viewsets.ReadOnlyModelViewSet): queryset=BlogCategory.objects.all(); serializer_class=BlogCategorySerializer; permission_classes=[permissions.AllowAny]; lookup_field='slug'
class BlogPostViewSet(viewsets.ReadOnlyModelViewSet): queryset=BlogPost.objects.filter(status='published').select_related('category','author'); serializer_class=BlogPostSerializer; permission_classes=[permissions.AllowAny]; lookup_field='slug'; search_fields=('title','excerpt','content'); filterset_fields=('category__slug',)
