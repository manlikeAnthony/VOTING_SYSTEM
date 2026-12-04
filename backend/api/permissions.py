from rest_framework.permissions import BasePermission

from .models import Role


class _RolePermission(BasePermission):
    role = None

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == self.role)


class IsAdmin(_RolePermission):
    """requireRole("ADMIN")"""

    role = Role.ADMIN


class IsVoter(_RolePermission):
    """requireRole("VOTER")"""

    role = Role.VOTER
