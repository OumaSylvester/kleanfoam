from rest_framework import permissions


def is_admin_user(user):
    """Return True if the user has admin privileges via staff flags or profile."""
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    profile = getattr(user, 'kleanfoam_profile', None)
    return bool(profile and profile.is_admin)


class IsAdminUser(permissions.BasePermission):
    """Allow access only to users marked as Kleanfoam admins or Django staff."""

    def has_permission(self, request, view):
        return is_admin_user(request.user)
