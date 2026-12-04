import uuid
from datetime import timedelta

import jwt
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import authentication, exceptions

from .models import User


def create_access_token(user):
    now = timezone.now()
    payload = {
        "sub": str(user.id),
        "role": user.role,  # informational only; the DB role is what is enforced
        "iat": now,
        "exp": now + timedelta(minutes=settings.JWT_EXPIRY_MINUTES),
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")


class JWTAuthentication(authentication.BaseAuthentication):
    """requireAuth: verify signature + expiry, then load the CURRENT account.

    A disabled user is rejected even if their token has not expired (FR-06).
    """

    def authenticate(self, request):
        parts = authentication.get_authorization_header(request).split()
        if not parts or parts[0].lower() != b"bearer":
            return None
        if len(parts) != 2:
            raise exceptions.AuthenticationFailed("Invalid Authorization header.")
        try:
            payload = jwt.decode(
                parts[1].decode("utf-8"),
                settings.JWT_SECRET,
                algorithms=["HS256"],
                options={"require": ["exp", "sub"]},
            )
        except (jwt.PyJWTError, UnicodeDecodeError):
            raise exceptions.AuthenticationFailed("Invalid or expired token.")
        try:
            user = User.objects.get(pk=payload["sub"])
        except (User.DoesNotExist, ValueError, DjangoValidationError):
            raise exceptions.AuthenticationFailed("Invalid token.")
        if not user.is_active:
            raise exceptions.AuthenticationFailed("Account is disabled.")
        return (user, payload)

    def authenticate_header(self, request):
        return "Bearer"
