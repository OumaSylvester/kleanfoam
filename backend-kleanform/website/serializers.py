from rest_framework import serializers
from .models import BusinessSettings,ServiceArea,Testimonial,ContactMessage
class BusinessSettingsSerializer(serializers.ModelSerializer):
 class Meta: model=BusinessSettings; fields=('company_name','descriptor','tagline','email','phone','whatsapp_number','address','business_hours','facebook_url','instagram_url','tiktok_url')
class ServiceAreaSerializer(serializers.ModelSerializer):
 class Meta: model=ServiceArea; fields='__all__'
class TestimonialSerializer(serializers.ModelSerializer):
 class Meta: model=Testimonial; fields=('id','customer_name','quote','service_name')
class ContactMessageSerializer(serializers.ModelSerializer):
 class Meta: model=ContactMessage; fields=('name','email','phone','subject','message')
