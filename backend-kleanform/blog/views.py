from django.db.models.deletion import ProtectedError
from rest_framework import permissions, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from auth.permissions import IsAdminUser, is_admin_user
from .models import BlogCategory, BlogPost
from .serializers import BlogCategorySerializer, BlogPostSerializer


class BlogCategoryViewSet(viewsets.ModelViewSet):
    """Public read for blog categories; full CRUD for admins."""

    queryset = BlogCategory.objects.all()
    serializer_class = BlogCategorySerializer
    lookup_field = 'slug'

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    'detail': (
                        'Cannot delete this blog category while articles '
                        'reference it.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


class BlogPostViewSet(viewsets.ModelViewSet):
    """Public read for published posts; full CRUD for admins."""

    serializer_class = BlogPostSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    lookup_field = 'slug'
    search_fields = ('title', 'excerpt', 'content')
    filterset_fields = ('category__slug', 'status')

    def get_queryset(self):
        queryset = BlogPost.objects.select_related('category', 'author')
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(status='published')

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
