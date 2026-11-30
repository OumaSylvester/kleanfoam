from django.contrib import admin

from .models import (
    BusinessSettings,
    ContactMessage,
    ServiceArea,
    Testimonial,
)


@admin.register(BusinessSettings)
class SettingsAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'email', 'phone')


@admin.register(ServiceArea)
class AreaAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_active')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ('customer_name', 'service_name', 'is_published')
    list_editable = ('is_published',)


@admin.register(ContactMessage)
class ContactAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'subject', 'is_read', 'created_at')
    list_filter = ('is_read',)
    readonly_fields = ('created_at',)
