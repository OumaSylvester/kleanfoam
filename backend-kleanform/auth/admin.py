from django.contrib import admin

from .models import CustomerProfile, Notification, SystemConfig


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone', 'role', 'is_admin', 'created_at')
    list_filter = ('role', 'is_admin')
    search_fields = ('user__email', 'user__first_name', 'phone')


@admin.register(SystemConfig)
class SystemConfigAdmin(admin.ModelAdmin):
    list_display = ('name', 'value', 'is_default', 'updated_at')
    list_filter = ('name', 'is_default')
    search_fields = ('name', 'value')


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'recipient',
        'recipient_email',
        'for_admin',
        'notification_type',
        'is_read',
        'created_at',
    )
    list_filter = ('notification_type', 'is_read', 'for_admin')
    search_fields = ('title', 'message', 'recipient_email')
