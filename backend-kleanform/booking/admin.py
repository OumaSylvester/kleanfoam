from django.contrib import admin

from .models import (
    Booking,
    BookingStatusHistory,
    PaymentTransaction,
    QuoteRequest,
)


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = (
        'reference',
        'provider',
        'amount',
        'currency',
        'status',
        'provider_reference',
        'created_at',
    )
    list_filter = ('provider', 'status')
    search_fields = ('reference', 'provider_reference', 'checkout_request_id', 'email', 'phone_number')
    readonly_fields = ('reference', 'created_at', 'updated_at')


class HistoryInline(admin.TabularInline):
    model = BookingStatusHistory
    extra = 0
    readonly_fields = ('status', 'note', 'changed_by', 'created_at')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'invoice_number',
        'customer_name',
        'service',
        'preferred_date',
        'status',
        'payment_status',
        'amount',
        'created_at',
    )
    list_filter = ('status', 'payment_status', 'source', 'service', 'preferred_date')
    search_fields = ('invoice_number', 'reference', 'customer_name', 'email', 'phone')
    inlines = [HistoryInline]

    def save_model(self, request, obj, form, change):
        previous = (
            Booking.objects.filter(pk=obj.pk)
            .values_list('status', flat=True)
            .first()
            if obj.pk
            else None
        )
        super().save_model(request, obj, form, change)
        if previous and previous != obj.status:
            BookingStatusHistory.objects.create(
                booking=obj,
                status=obj.status,
                note='Status updated in administration',
                changed_by=request.user,
            )


@admin.register(QuoteRequest)
class QuoteAdmin(admin.ModelAdmin):
    list_display = (
        'reference',
        'name',
        'customer_type',
        'status',
        'quoted_amount',
        'valid_until',
        'created_at',
    )
    list_filter = ('status', 'customer_type')
    search_fields = ('name', 'email', 'phone')
    list_editable = ('status', 'quoted_amount')
    readonly_fields = ('reference', 'created_at')
    fieldsets = (
        (
            None,
            {
                'fields': (
                    'reference',
                    'name',
                    'email',
                    'phone',
                    'customer_type',
                    'services',
                    'location',
                    'project_details',
                    'preferred_date',
                ),
            },
        ),
        (
            'Quotation',
            {
                'fields': (
                    'status',
                    'quoted_amount',
                    'terms',
                    'valid_until',
                    'internal_notes',
                ),
            },
        ),
        ('System', {'fields': ('customer', 'created_at')}),
    )
