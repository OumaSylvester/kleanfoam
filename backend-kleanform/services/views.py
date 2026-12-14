from django.db.models.deletion import ProtectedError
from rest_framework import permissions, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from auth.permissions import IsAdminUser, is_admin_user
from .models import Service, ServiceCategory
from .serializers import ServiceCategorySerializer, ServiceSerializer


class ServiceCategoryViewSet(viewsets.ModelViewSet):
    """Public read for active categories; full CRUD for admins."""

    serializer_class = ServiceCategorySerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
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

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    'detail': (
                        'Cannot delete this category while services belong to '
                        'it. Move or delete those services first, or mark the '
                        'category inactive.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )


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

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    'detail': (
                        'Cannot delete this service because existing bookings '
                        'reference it. Mark it as inactive instead.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
