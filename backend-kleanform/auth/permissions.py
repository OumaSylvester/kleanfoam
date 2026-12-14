from django.contrib.auth.models import Group
from rest_framework import permissions

from .models import CustomerProfile

ADMIN_GROUP_NAME = 'Kleanfoam Admin'
CUSTOMER_GROUP_NAME = 'Kleanfoam Customer'


def get_user_role(user):
    """Determine effective user role using active status, groups, staff flags, and profile."""
    if not user or not user.is_authenticated or not user.is_active:
        return 'anonymous'

    if user.is_superuser:
        return CustomerProfile.ROLE_ADMIN

    profile = getattr(user, 'kleanfoam_profile', None)
    in_admin_group = user.groups.filter(name=ADMIN_GROUP_NAME).exists()

    if in_admin_group and user.is_staff:
        return CustomerProfile.ROLE_ADMIN

    if profile is not None:
        if profile.role == CustomerProfile.ROLE_ADMIN and profile.is_admin and user.is_staff:
            return CustomerProfile.ROLE_ADMIN
        if profile.role == CustomerProfile.ROLE_ADMIN and profile.is_admin:
            return CustomerProfile.ROLE_ADMIN
        return CustomerProfile.ROLE_CUSTOMER

    if user.is_staff:
        return CustomerProfile.ROLE_ADMIN

    return CustomerProfile.ROLE_CUSTOMER


def is_admin_user(user):
    """Return True only if the active user holds verified administrator privileges."""
    return get_user_role(user) == CustomerProfile.ROLE_ADMIN


def sync_user_role(user, role):
    """Synchronize CustomerProfile role, is_admin, Django Group, and is_staff."""
    normalized_role = (
        CustomerProfile.ROLE_ADMIN
        if role == CustomerProfile.ROLE_ADMIN
        else CustomerProfile.ROLE_CUSTOMER
    )
    is_admin = normalized_role == CustomerProfile.ROLE_ADMIN

    profile, _ = CustomerProfile.objects.get_or_create(user=user)
    profile.role = normalized_role
    profile.is_admin = is_admin
    profile.save(update_fields=['role', 'is_admin'])

    if user.is_staff != is_admin and not user.is_superuser:
        user.is_staff = is_admin
        user.save(update_fields=['is_staff'])

    admin_group, _ = Group.objects.get_or_create(name=ADMIN_GROUP_NAME)
    customer_group, _ = Group.objects.get_or_create(name=CUSTOMER_GROUP_NAME)
    if is_admin:
        user.groups.add(admin_group)
        user.groups.remove(customer_group)
    else:
        user.groups.add(customer_group)
        user.groups.remove(admin_group)

    return profile


class IsAdminUser(permissions.BasePermission):
    """Allow access only to active users with verified administrator role."""

    def has_permission(self, request, view):
        return is_admin_user(request.user)
