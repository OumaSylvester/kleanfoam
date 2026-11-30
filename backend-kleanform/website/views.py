from rest_framework import generics,viewsets,permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import BusinessSettings,ServiceArea,Testimonial
from .serializers import BusinessSettingsSerializer,ServiceAreaSerializer,TestimonialSerializer,ContactMessageSerializer
class BusinessSettingsView(APIView):
 permission_classes=[permissions.AllowAny]
 def get(self,request):
  obj=BusinessSettings.objects.first(); return Response(BusinessSettingsSerializer(obj).data if obj else {'company_name':'Kleanfoam Group','descriptor':'Cleaning · Laundry · Auto Care'})
class ServiceAreaViewSet(viewsets.ReadOnlyModelViewSet): queryset=ServiceArea.objects.filter(is_active=True); serializer_class=ServiceAreaSerializer; permission_classes=[permissions.AllowAny]; lookup_field='slug'
class TestimonialViewSet(viewsets.ReadOnlyModelViewSet): queryset=Testimonial.objects.filter(is_published=True); serializer_class=TestimonialSerializer; permission_classes=[permissions.AllowAny]
class ContactMessageView(generics.CreateAPIView): serializer_class=ContactMessageSerializer; permission_classes=[permissions.AllowAny]

from django.http import HttpResponse
from django.utils.html import escape
from booking.models import Service
from blog.models import BlogPost

def sitemap_view(request):
    base=request.build_absolute_uri('/').rstrip('/')
    urls=['/','/services','/about','/contact','/service-areas','/blog','/book','/request-quote']
    urls += [f'/services/{slug}' for slug in Service.objects.filter(is_active=True).values_list('slug',flat=True)]
    urls += [f'/blog/{slug}' for slug in BlogPost.objects.filter(status='published').values_list('slug',flat=True)]
    items=''.join(f'<url><loc>{escape(base + path)}</loc></url>' for path in urls)
    return HttpResponse(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{items}</urlset>',content_type='application/xml')
