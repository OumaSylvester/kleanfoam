from django.http import HttpResponse
from django.utils.html import escape
from rest_framework import generics, permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from auth.permissions import IsAdminUser, is_admin_user
from blog.models import BlogPost
from booking.models import Service
from .models import (
    BusinessSettings,
    ContactMessage,
    ServiceArea,
    Testimonial,
)
from .serializers import (
    BusinessSettingsSerializer,
    ContactMessageSerializer,
    ServiceAreaSerializer,
    TestimonialSerializer,
)


class BusinessSettingsView(APIView):
    """Public read and admin update for business contact settings."""

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminUser()]

    def get(self, request):
        obj = BusinessSettings.objects.first()
        if obj:
            return Response(BusinessSettingsSerializer(obj).data)
        return Response(
            {
                'company_name': 'Kleanfoam Group',
                'descriptor': 'Cleaning · Laundry · Auto Care',
            }
        )

    def patch(self, request):
        obj = BusinessSettings.objects.first() or BusinessSettings.objects.create()
        serializer = BusinessSettingsSerializer(
            obj,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ServiceAreaViewSet(viewsets.ModelViewSet):
    """Public read for active service areas; full CRUD for admins."""

    serializer_class = ServiceAreaSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        if is_admin_user(self.request.user):
            return ServiceArea.objects.all()
        return ServiceArea.objects.filter(is_active=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]


class TestimonialViewSet(viewsets.ModelViewSet):
    """Public read for published testimonials; full CRUD for admins."""

    serializer_class = TestimonialSerializer

    def get_queryset(self):
        if is_admin_user(self.request.user):
            return Testimonial.objects.all()
        return Testimonial.objects.filter(is_published=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsAdminUser()]


class ContactMessageView(generics.CreateAPIView):
    """Public endpoint to submit contact inquiries."""

    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]


class ContactMessageAdminViewSet(viewsets.ModelViewSet):
    """Admin endpoint to review and manage contact inquiries."""

    queryset = ContactMessage.objects.order_by('-created_at')
    serializer_class = ContactMessageSerializer
    permission_classes = [IsAdminUser]


def sitemap_view(request):
    """Generate XML sitemap covering public pages, services, and blog posts."""
    base = request.build_absolute_uri('/').rstrip('/')
    urls = [
        '/',
        '/services',
        '/about',
        '/contact',
        '/service-areas',
        '/blog',
        '/book',
        '/request-quote',
    ]
    urls += [
        f'/services/{slug}'
        for slug in Service.objects.filter(is_active=True).values_list(
            'slug',
            flat=True,
        )
    ]
    urls += [
        f'/blog/{slug}'
        for slug in BlogPost.objects.filter(status='published').values_list(
            'slug',
            flat=True,
        )
    ]
    items = ''.join(
        f'<url><loc>{escape(base + path)}</loc></url>' for path in urls
    )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f'{items}</urlset>'
    )
    return HttpResponse(xml, content_type='application/xml')
