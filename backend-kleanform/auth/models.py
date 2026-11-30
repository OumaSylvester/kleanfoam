from django.contrib.auth.models import User
from django.db import models


class CustomerProfile(models.Model):
    """Stores Kleanfoam-specific profile attributes for an auth user."""

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='kleanfoam_profile',
    )
    phone = models.CharField(max_length=30, blank=True)
    is_admin = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.get_full_name() or self.user.username
