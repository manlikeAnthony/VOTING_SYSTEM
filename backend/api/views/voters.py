from django.db import IntegrityError, transaction
from rest_framework.views import APIView

from ..errors import APIError
from ..models import ElectionStatus, Role, User
from ..permissions import IsAdmin
from ..serializers import (
    VoterCreateSerializer, VoterStatusSerializer, VoterUpdateSerializer, present_voter,
)
from ..utils import created, ok

LIST_LIMIT = 500


def _get_voter(voter_id):
    try:
        return User.objects.get(pk=voter_id, role=Role.VOTER)
    except User.DoesNotExist:
        raise APIError(404, "NOT_FOUND", "Voter not found.")


def _check_unique(email, matric, exclude_id=None):
    qs = User.objects.all()
    if exclude_id:
        qs = qs.exclude(pk=exclude_id)
    if qs.filter(email__iexact=email).exists():
        raise APIError(409, "EMAIL_EXISTS", "A user with this email already exists.")
    if qs.filter(matric_number__iexact=matric).exists():
        raise APIError(409, "MATRIC_NUMBER_EXISTS", "A user with this matric number already exists.")


class VoterListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = User.objects.filter(role=Role.VOTER).order_by("name")
        search = request.query_params.get("search", "").strip()
        if search:
            from django.db.models import Q

            qs = qs.filter(
                Q(name__icontains=search) | Q(email__icontains=search) | Q(matric_number__icontains=search)
            )
        active = request.query_params.get("active")
        if active is not None:
            if active.lower() not in ("true", "false"):
                raise APIError(400, "VALIDATION_ERROR", "active must be true or false.")
            qs = qs.filter(is_active=active.lower() == "true")
        return ok([present_voter(u) for u in qs[:LIST_LIMIT]])

    def post(self, request):
        s = VoterCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        email, matric = d["email"].strip().lower(), d["matricNumber"].strip()
        _check_unique(email, matric)
        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    email=email, password=d["temporaryPassword"], name=d["name"].strip(),
                    matric_number=matric, role=Role.VOTER,
                )
        except IntegrityError:  # lost a race with a concurrent create
            raise APIError(409, "DUPLICATE_USER_IDENTIFIER", "Email or matric number already exists.")
        return created(present_voter(user))


class VoterDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, voter_id):
        return ok(present_voter(_get_voter(voter_id)))

    def put(self, request, voter_id):
        user = _get_voter(voter_id)
        s = VoterUpdateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        email, matric = d["email"].strip().lower(), d["matricNumber"].strip()
        _check_unique(email, matric, exclude_id=user.id)
        user.name, user.email, user.matric_number = d["name"].strip(), email, matric
        try:
            with transaction.atomic():
                user.save()
        except IntegrityError:
            raise APIError(409, "DUPLICATE_USER_IDENTIFIER", "Email or matric number already exists.")
        return ok(present_voter(user))


class VoterStatusView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, voter_id):
        user = _get_voter(voter_id)
        s = VoterStatusSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user.is_active = s.validated_data["isActive"]
        user.save(update_fields=["is_active", "updated_at"])
        return ok(present_voter(user))
