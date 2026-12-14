from django.http import HttpResponse
from django.utils.html import escape
from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from auth.permissions import IsAdminUser, is_admin_user
from blog.models import BlogPost
from services.models import Service
from .models import (
    BusinessSettings,
    ContactMessage,
    Review,
    ServiceArea,
    Testimonial,
)
from .serializers import (
    BusinessSettingsSerializer,
    ContactMessageSerializer,
    ReviewSerializer,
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
                'descriptor': (
                    'Laundry · Residential & Office Cleaning · '
                    'Car Wash & Detailing'
                ),
                'tagline': 'A Higher Standard of Care',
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


class ReviewViewSet(viewsets.ModelViewSet):
    """Client reviews rated out of 5 with admin visibility toggle."""

    serializer_class = ReviewSerializer
    search_fields = ('customer_name', 'service_name', 'comment')
    filterset_fields = ('rating', 'show_to_customers')

    def get_queryset(self):
        queryset = Review.objects.select_related('service', 'customer')
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(show_to_customers=True)

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        if self.action == 'create':
            return [permissions.IsAuthenticated()]
        return [IsAdminUser()]

    def perform_create(self, serializer):
        user = self.request.user
        is_admin = is_admin_user(user)
        show_to_customers = (
            bool(serializer.validated_data.get('show_to_customers', False))
            if is_admin
            else False
        )
        customer_name = (
            serializer.validated_data.get('customer_name')
            or user.get_full_name()
            or user.username
        )
        serializer.save(
            customer=user if not is_admin else None,
            customer_name=customer_name,
            show_to_customers=show_to_customers,
        )

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[IsAdminUser],
    )
    def toggle_visibility(self, request, pk=None):
        review = self.get_object()
        if 'show_to_customers' in request.data:
            review.show_to_customers = bool(request.data.get('show_to_customers'))
        else:
            review.show_to_customers = not review.show_to_customers
        review.save(update_fields=['show_to_customers'])
        return Response(self.get_serializer(review).data)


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
