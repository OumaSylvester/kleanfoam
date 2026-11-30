from django.contrib import admin
from .models import CustomerProfile


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone', 'is_admin', 'created_at')
    list_filter = ('is_admin',)
    search_fields = ('user__email', 'user__first_name', 'phone')
