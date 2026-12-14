from django.db import models


class ServiceCategory(models.Model):
    """High-level division of Kleanfoam services (e.g. Cleaning, Laundry)."""

    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='categories/', blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ('sort_order', 'name')

    def __str__(self):
        return self.name


class Service(models.Model):
    """Individual service offering within a category."""

    PRICE_MODE_CHOICES = [
        ('quote', 'Request a quote'),
        ('starting', 'Starting from'),
    ]

    category = models.ForeignKey(
        ServiceCategory,
        on_delete=models.PROTECT,
        related_name='services',
    )
    name = models.CharField(max_length=160)
    slug = models.SlugField(unique=True)
    summary = models.CharField(max_length=280)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='services/', blank=True)
    benefits = models.JSONField(default=list, blank=True)
    price_mode = models.CharField(
        max_length=20,
        choices=PRICE_MODE_CHOICES,
        default='quote',
    )
    starting_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
    )
    supports_weight = models.BooleanField(default=False)
    price_per_kg = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('category__sort_order', 'name')

    def __str__(self):
        return self.name

