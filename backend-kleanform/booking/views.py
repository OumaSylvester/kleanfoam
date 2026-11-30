from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from auth.permissions import IsAdminUser, is_admin_user
from .models import (
    Booking,
    BookingStatusHistory,
    QuoteRequest,
)
from .serializers import (
    AdminBookingSerializer,
    AdminQuoteRequestSerializer,
    BookingHistorySerializer,
    BookingSerializer,
    QuoteRequestSerializer,
)



class BookingViewSet(viewsets.ModelViewSet):
    """Booking endpoint scoped to owner email for customers and full CRUD for admins."""

    throttle_classes = [AnonRateThrottle]
    search_fields = (
        'reference',
        'customer_name',
        'email',
        'phone',
        'location',
        'service__name',
    )
    filterset_fields = ('status', 'payment_status', 'service__slug')

    def get_serializer_class(self):
        if is_admin_user(self.request.user) and self.action != 'create':
            return AdminBookingSerializer
        return BookingSerializer

    def get_queryset(self):
        queryset = Booking.objects.select_related(
            'service',
            'customer',
        ).prefetch_related('history')
        user = self.request.user

        if is_admin_user(user):
            return queryset
        if not user.is_authenticated:
            return queryset.none()
        if user.email:
            return queryset.filter(
                Q(customer=user) | Q(email__iexact=user.email)
            )
        return queryset.filter(customer=user)

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        if is_admin_user(self.request.user):
            return [IsAdminUser()]
        if self.action in ('list', 'retrieve', 'history'):
            return [permissions.IsAuthenticated()]
        return [IsAdminUser()]

    def perform_update(self, serializer):
        previous_status = serializer.instance.status
        booking = serializer.save()
        if booking.status != previous_status:
            BookingStatusHistory.objects.create(
                booking=booking,
                status=booking.status,
                note=self.request.data.get(
                    'status_note',
                    'Updated by administrator',
                ),
                changed_by=self.request.user,
            )

    @action(
        detail=True,
        methods=['get'],
        permission_classes=[permissions.IsAuthenticated],
    )
    def history(self, request, pk=None):
        booking = self.get_object()
        serializer = BookingHistorySerializer(booking.history.all(), many=True)
        return Response(serializer.data)

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[IsAdminUser],
    )
    def update_status(self, request, pk=None):
        booking = self.get_object()
        new_status = request.data.get('status')
        if new_status not in dict(Booking.STATUS):
            return Response(
                {'detail': 'Invalid status.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = new_status
        booking.save(update_fields=['status', 'updated_at'])
        BookingStatusHistory.objects.create(
            booking=booking,
            status=new_status,
            note=request.data.get('note', ''),
            changed_by=request.user,
        )
        return Response(self.get_serializer(booking).data)


class QuoteRequestViewSet(viewsets.ModelViewSet):
    """Quote endpoint scoped to owner email for customers and full CRUD for admins."""

    throttle_classes = [AnonRateThrottle]
    search_fields = ('reference', 'name', 'email', 'phone', 'location')
    filterset_fields = ('status', 'customer_type')

    def get_serializer_class(self):
        if is_admin_user(self.request.user) and self.action != 'create':
            return AdminQuoteRequestSerializer
        return QuoteRequestSerializer

    def get_queryset(self):
        queryset = QuoteRequest.objects.prefetch_related('services')
        user = self.request.user

        if is_admin_user(user):
            return queryset
        if not user.is_authenticated:
            return queryset.none()
        if user.email:
            return queryset.filter(
                Q(customer=user) | Q(email__iexact=user.email)
            )
        return queryset.filter(customer=user)

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        if is_admin_user(self.request.user):
            return [IsAdminUser()]
        if self.action in ('list', 'retrieve', 'respond'):
            return [permissions.IsAuthenticated()]
        return [IsAdminUser()]

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[permissions.IsAuthenticated],
    )
    def respond(self, request, pk=None):
        quote = self.get_object()
        decision = request.data.get('decision')
        if decision not in ('accepted', 'declined'):
            return Response(
                {'detail': 'Decision must be accepted or declined.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quote.status not in ('prepared', 'sent'):
            return Response(
                {'detail': 'This quotation is not ready for a response.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        quote.status = decision
        quote.save(update_fields=['status'])
        return Response(self.get_serializer(quote).data)
