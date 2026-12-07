from django.core.cache import cache  # noqa: F401  (throttle storage)
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ..auth import create_access_token
from ..errors import APIError
from ..models import Role, User
from ..serializers import (
    ForgotPasswordSerializer, LoginSerializer, ResetPasswordSerializer,
    VoterRegistrationSerializer, present_me, present_user,
)
from ..utils import created, no_content, ok

# Pre-computed hash so unknown emails cost the same time as wrong passwords.
_DUMMY_HASH = None


def _dummy_check(password):
    global _DUMMY_HASH
    from django.contrib.auth.hashers import check_password, make_password

    if _DUMMY_HASH is None:
        _DUMMY_HASH = make_password("not-a-real-password")
    check_password(password, _DUMMY_HASH)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        s = LoginSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        email = s.validated_data["email"].strip().lower()
        password = s.validated_data["password"]

        user = User.objects.filter(email=email).first()
        if user is None:
            _dummy_check(password)
        # Same generic error for unknown email, wrong password and inactive account.
        if user is None or not user.check_password(password) or not user.is_active:
            raise APIError(401, "INVALID_CREDENTIALS", "Invalid email or password.")
        return ok({"accessToken": create_access_token(user), "user": present_user(user)})


class VoterRegistrationView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "registration"

    def post(self, request):
        s = VoterRegistrationSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        email, matric = d["email"].strip().lower(), d["matricNumber"].strip()
        if User.objects.filter(email__iexact=email).exists():
            raise APIError(409, "EMAIL_EXISTS", "A user with this email already exists.")
        if User.objects.filter(matric_number__iexact=matric).exists():
            raise APIError(409, "MATRIC_NUMBER_EXISTS", "A user with this matric number already exists.")
        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    email=email,
                    password=d["password"],
                    name=d["name"].strip(),
                    matric_number=matric,
                    role=Role.VOTER,
                )
        except IntegrityError:
            raise APIError(409, "DUPLICATE_USER_IDENTIFIER", "Email or matric number already exists.")
        return created({"accessToken": create_access_token(user), "user": present_user(user)})


class ForgotPasswordView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        s = ForgotPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        email = s.validated_data["email"].strip().lower()
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = (
                f"{settings.FRONTEND_URL.rstrip('/')}/reset-password"
                f"?uid={uid}&token={token}"
            )
            send_mail(
                "Reset your CastIt password",
                f"Use this link within one hour to reset your password:\n\n{reset_url}",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=False,
            )
        return ok({"message": "If an active account exists, a password reset link has been sent."})


class ResetPasswordView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        s = ResetPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        try:
            user_id = force_str(urlsafe_base64_decode(d["uid"]))
            user = User.objects.get(pk=user_id, is_active=True)
        except (ValueError, TypeError, UnicodeDecodeError, User.DoesNotExist):
            raise APIError(400, "INVALID_RESET_LINK", "This password reset link is invalid or has expired.")
        if not default_token_generator.check_token(user, d["token"]):
            raise APIError(400, "INVALID_RESET_LINK", "This password reset link is invalid or has expired.")
        user.set_password(d["newPassword"])
        user.save(update_fields=["password"])
        return ok({"message": "Password updated."})


class MeView(APIView):
    def get(self, request):
        return ok(present_me(request.user))


class LogoutView(APIView):
    def post(self, request):
        # Stateless JWT: the client discards the token.
        return no_content()
