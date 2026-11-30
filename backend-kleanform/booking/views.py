from rest_framework import viewsets,permissions,status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from .models import ServiceCategory,Service,Booking,QuoteRequest,BookingStatusHistory
from .serializers import ServiceCategorySerializer,ServiceSerializer,BookingSerializer,QuoteRequestSerializer,BookingHistorySerializer
class StaffWritePublicRead(viewsets.ModelViewSet):
    def get_permissions(self): return [permissions.AllowAny()] if self.action in ('list','retrieve') else [permissions.IsAdminUser()]
class ServiceCategoryViewSet(StaffWritePublicRead):
    queryset=ServiceCategory.objects.filter(is_active=True); serializer_class=ServiceCategorySerializer
class ServiceViewSet(StaffWritePublicRead):
    queryset=Service.objects.filter(is_active=True).select_related('category'); serializer_class=ServiceSerializer; lookup_field='slug'; search_fields=('name','summary','description'); filterset_fields=('category__slug',)
    def get_permissions(self): return [permissions.AllowAny()] if self.action in ('list','retrieve') else [permissions.IsAdminUser()]
class BookingViewSet(viewsets.ModelViewSet):
    serializer_class=BookingSerializer; throttle_classes=[AnonRateThrottle]
    def get_queryset(self):
        qs=Booking.objects.select_related('service','customer').prefetch_related('history')
        return qs if self.request.user.is_staff else qs.filter(customer=self.request.user) if self.request.user.is_authenticated else qs.none()
    def get_permissions(self):
        if self.action == 'create': return [permissions.AllowAny()]
        if self.request.user.is_staff: return [permissions.IsAdminUser()]
        if self.action in ('list','retrieve','history'): return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]
    @action(detail=True,methods=['get'],permission_classes=[permissions.IsAuthenticated])
    def history(self,request,pk=None):
        booking=self.get_object(); return Response(BookingHistorySerializer(booking.history.all(),many=True).data)
    @action(detail=True,methods=['post'],permission_classes=[permissions.IsAdminUser])
    def update_status(self,request,pk=None):
        booking=self.get_object(); new_status=request.data.get('status')
        if new_status not in dict(Booking.STATUS): return Response({'detail':'Invalid status.'},status=400)
        booking.status=new_status; booking.save(update_fields=['status','updated_at']); BookingStatusHistory.objects.create(booking=booking,status=new_status,note=request.data.get('note',''),changed_by=request.user)
        return Response(self.get_serializer(booking).data)
class QuoteRequestViewSet(viewsets.ModelViewSet):
    serializer_class=QuoteRequestSerializer; throttle_classes=[AnonRateThrottle]
    def get_queryset(self):
        qs=QuoteRequest.objects.prefetch_related('services')
        return qs if self.request.user.is_staff else qs.filter(customer=self.request.user) if self.request.user.is_authenticated else qs.none()
    def get_permissions(self):
        if self.action == 'create': return [permissions.AllowAny()]
        if self.request.user.is_staff: return [permissions.IsAdminUser()]
        if self.action in ('list','retrieve','respond'): return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]
    @action(detail=True,methods=['post'],permission_classes=[permissions.IsAuthenticated])
    def respond(self,request,pk=None):
        quote=self.get_object()
        decision=request.data.get('decision')
        if decision not in ('accepted','declined'):
            return Response({'detail':'Decision must be accepted or declined.'},status=400)
        if quote.status not in ('prepared','sent'):
            return Response({'detail':'This quotation is not ready for a response.'},status=400)
        quote.status=decision; quote.save(update_fields=['status'])
        return Response(self.get_serializer(quote).data)
