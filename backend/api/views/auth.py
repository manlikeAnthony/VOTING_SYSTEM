from django.core.cache import cache  # noqa: F401  (throttle storage)
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ..auth import create_access_token
from ..errors import APIError
from ..models import User
from ..serializers import LoginSerializer, present_me, present_user
from ..utils import no_content, ok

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


class MeView(APIView):
    def get(self, request):
        return ok(present_me(request.user))


class LogoutView(APIView):
    def post(self, request):
        # Stateless JWT: the client discards the token.
        return no_content()
