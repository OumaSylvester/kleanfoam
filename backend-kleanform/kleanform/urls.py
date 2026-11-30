from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from booking.views import ServiceCategoryViewSet, ServiceViewSet, BookingViewSet, QuoteRequestViewSet
from website.views import BusinessSettingsView, ServiceAreaViewSet, TestimonialViewSet, ContactMessageView, sitemap_view
from blog.views import BlogCategoryViewSet, BlogPostViewSet
from auth.views import RegisterView, MeView

admin.site.site_header = 'Kleanfoam Group Administration'
admin.site.site_title = 'Kleanfoam Admin'
admin.site.index_title = 'Manage the Kleanfoam digital platform'

router=DefaultRouter()
router.register('categories',ServiceCategoryViewSet,basename='category')
router.register('services',ServiceViewSet,basename='service')
router.register('bookings',BookingViewSet,basename='booking')
router.register('quotes',QuoteRequestViewSet,basename='quote')
router.register('service-areas',ServiceAreaViewSet,basename='area')
router.register('testimonials',TestimonialViewSet,basename='testimonial')
router.register('blog/categories',BlogCategoryViewSet,basename='blog-category')
router.register('blog/posts',BlogPostViewSet,basename='blog-post')
urlpatterns=[path('admin/',admin.site.urls),path('sitemap.xml',sitemap_view),path('api/v1/',include(router.urls)),path('api/v1/auth/register/',RegisterView.as_view()),path('api/v1/auth/me/',MeView.as_view()),path('api/v1/settings/',BusinessSettingsView.as_view()),path('api/v1/contact/',ContactMessageView.as_view())]
if settings.HAS_JWT:
    from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
    urlpatterns += [path('api/v1/auth/token/',TokenObtainPairView.as_view()),path('api/v1/auth/token/refresh/',TokenRefreshView.as_view())]
if settings.DEBUG: urlpatterns += static(settings.MEDIA_URL,document_root=settings.MEDIA_ROOT)
