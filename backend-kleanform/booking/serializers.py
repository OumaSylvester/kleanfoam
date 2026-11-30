from rest_framework import serializers
from django.conf import settings
from django.core.mail import send_mail
from .models import ServiceCategory,Service,Booking,BookingStatusHistory,QuoteRequest
class ServiceCategorySerializer(serializers.ModelSerializer):
    class Meta: model=ServiceCategory; fields='__all__'
class ServiceSerializer(serializers.ModelSerializer):
    category_name=serializers.CharField(source='category.name',read_only=True)
    class Meta: model=Service; fields='__all__'
class BookingSerializer(serializers.ModelSerializer):
    service_slug=serializers.SlugRelatedField(source='service',slug_field='slug',queryset=Service.objects.filter(is_active=True),write_only=True)
    service_name=serializers.CharField(source='service.name',read_only=True)
    status_label=serializers.CharField(source='get_status_display',read_only=True)
    class Meta:
        model=Booking; fields=('id','reference','customer_name','email','phone','service','service_slug','service_name','property_type','location','preferred_date','preferred_time','details','status','status_label','created_at','updated_at'); read_only_fields=('id','reference','status','created_at','updated_at','service')
    def create(self,validated_data):
        request=self.context.get('request')
        if request and request.user.is_authenticated: validated_data['customer']=request.user
        booking=super().create(validated_data); BookingStatusHistory.objects.create(booking=booking,status=booking.status,note='Booking received')
        recipients=[booking.email] + ([settings.ADMIN_EMAIL] if getattr(settings,'ADMIN_EMAIL','') else [])
        try: send_mail(f'Kleanfoam booking received — {booking.reference}', f'Thank you {booking.customer_name}. Your booking request for {booking.service.name} has been received and is pending review. This is not an appointment confirmation.', settings.DEFAULT_FROM_EMAIL, recipients, fail_silently=True)
        except Exception: pass
        return booking
class BookingHistorySerializer(serializers.ModelSerializer):
    class Meta: model=BookingStatusHistory; fields=('status','note','created_at')
class QuoteRequestSerializer(serializers.ModelSerializer):
    service_slugs=serializers.SlugRelatedField(source='services',slug_field='slug',many=True,queryset=Service.objects.filter(is_active=True),write_only=True)
    service_names=serializers.StringRelatedField(source='services',many=True,read_only=True)
    class Meta:
        model=QuoteRequest; fields=('id','reference','name','email','phone','customer_type','service_slugs','service_names','location','project_details','preferred_date','status','quoted_amount','terms','valid_until','created_at'); read_only_fields=('id','reference','status','quoted_amount','terms','valid_until','created_at')
    def create(self,validated_data):
        services=validated_data.pop('services'); request=self.context.get('request')
        if request and request.user.is_authenticated: validated_data['customer']=request.user
        obj=QuoteRequest.objects.create(**validated_data); obj.services.set(services)
        recipients=[obj.email] + ([settings.ADMIN_EMAIL] if getattr(settings,'ADMIN_EMAIL','') else [])
        try: send_mail(f'Kleanfoam quote request received — {obj.reference}', f'Thank you {obj.name}. Your quotation request has been received. Our team will review the details and contact you.', settings.DEFAULT_FROM_EMAIL, recipients, fail_silently=True)
        except Exception: pass
        return obj
