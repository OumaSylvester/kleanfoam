from django.contrib import admin

from .models import CustomerProfile


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone', 'role', 'is_admin', 'created_at')
    list_filter = ('role', 'is_admin')
    search_fields = ('user__email', 'user__first_name', 'phone')
