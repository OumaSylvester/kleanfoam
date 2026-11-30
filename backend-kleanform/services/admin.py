from django.contrib import admin

# Register your models here.
from django.contrib import admin

from .models import Service, ServiceCategory


@admin.register(ServiceCategory)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_active', 'sort_order')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'category',
        'price_mode',
        'starting_price',
        'is_active',
    )
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'summary')
    prepopulated_fields = {'slug': ('name',)}
