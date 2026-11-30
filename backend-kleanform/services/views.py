from rest_framework import viewsets, permissions
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import ServiceCategory, Service
from .serializers import ServiceCategorySerializer, ServiceSerializer
from auth.permissions import IsAdminUser, is_admin_user



class ServiceCategoryViewSet(viewsets.ModelViewSet):
    """Public read for active categories; full CRUD for admins."""

    serializer_class = ServiceCategorySerializer
    search_fields = ('name', 'description')

    def get_queryset(self):
        queryset = ServiceCategory.objects.all()
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(is_active=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]


class ServiceViewSet(viewsets.ModelViewSet):
    """Public read for active services; full CRUD for admins."""

    serializer_class = ServiceSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    lookup_field = 'slug'
    search_fields = ('name', 'summary', 'description')
    filterset_fields = ('category__slug', 'category', 'is_active', 'price_mode')

    def get_queryset(self):
        queryset = Service.objects.select_related('category')
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(is_active=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]
