from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from website.views import sitemap_view

admin.site.site_header = 'Kleanfoam Group Administration'
admin.site.site_title = 'Kleanfoam Admin'
admin.site.index_title = 'Manage the Kleanfoam digital platform'

urlpatterns = [
    path('admin/', admin.site.urls),
    path('sitemap.xml', sitemap_view, name='sitemap'),
    path('api/v1/auth/', include('auth.urls')),
    path('api/v1/blog/', include('blog.urls')),
    path('api/v1/', include('services.urls')),
    path('api/v1/', include('booking.urls')),
    path('api/v1/', include('website.urls')),
]

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )
