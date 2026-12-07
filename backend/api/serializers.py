"""Input validation (DRF serializers) and output presenters (plain dicts)."""
from rest_framework import serializers

from .errors import APIError
from .utils import iso


# ---------------------------------------------------------------- input ----
class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(max_length=255)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class VoterRegistrationSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=255)
    matricNumber = serializers.CharField(max_length=50)
    password = serializers.CharField(min_length=8, max_length=128, trim_whitespace=False)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=64)
    token = serializers.CharField(max_length=256)
    newPassword = serializers.CharField(min_length=8, max_length=128, trim_whitespace=False)


class SupportMessageSerializer(serializers.Serializer):
    topic = serializers.CharField(max_length=80)
    electionId = serializers.UUIDField(required=False, allow_null=True)
    message = serializers.CharField(max_length=5000, trim_whitespace=False)


class VoterCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=255)
    matricNumber = serializers.CharField(max_length=50)
    temporaryPassword = serializers.CharField(min_length=8, max_length=128, trim_whitespace=False)


class VoterUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=255)
    matricNumber = serializers.CharField(max_length=50)


class VoterStatusSerializer(serializers.Serializer):
    isActive = serializers.BooleanField()


class ElectionInputSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(allow_blank=True, required=False, default="")
    startAt = serializers.DateTimeField()
    endAt = serializers.DateTimeField()

    def validate(self, attrs):
        if attrs["startAt"] >= attrs["endAt"]:
            raise APIError(400, "INVALID_DATE_RANGE", "startAt must be earlier than endAt.")
        return attrs


class ElectionCreateSerializer(ElectionInputSerializer):
    positions = serializers.ListField(
        child=serializers.CharField(max_length=150), required=False, allow_empty=True
    )
    eligibleVoterIds = serializers.ListField(
        child=serializers.UUIDField(), required=False, allow_empty=True
    )
    allActiveVoters = serializers.BooleanField(required=False, default=False)


class PositionInputSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    description = serializers.CharField(allow_blank=True, required=False, default="")
    displayOrder = serializers.IntegerField(min_value=0, required=False)


class CandidateInputSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    bio = serializers.CharField(allow_blank=True, required=False, default="")
    photoUrl = serializers.URLField(max_length=500, allow_blank=True, allow_null=True, required=False)
    isActive = serializers.BooleanField(required=False)


class EligibilityInputSerializer(serializers.Serializer):
    voterId = serializers.UUIDField()


class SelectionSerializer(serializers.Serializer):
    positionId = serializers.UUIDField()
    candidateId = serializers.UUIDField()


class BallotInputSerializer(serializers.Serializer):
    # Deliberately no voterId: identity always comes from the token.
    selections = SelectionSerializer(many=True, allow_empty=False)


# --------------------------------------------------------------- output ----
def present_user(u):
    return {"id": str(u.id), "name": u.name, "email": u.email, "role": u.role}


def present_me(u):
    return {
        **present_user(u),
        "matricNumber": u.matric_number,
        "isActive": u.is_active,
    }


def present_voter(u):
    return {
        "id": str(u.id),
        "name": u.name,
        "email": u.email,
        "matricNumber": u.matric_number,
        "isActive": u.is_active,
        "createdAt": iso(u.created_at),
    }


def present_election(e, **extra):
    data = {
        "id": str(e.id),
        "title": e.title,
        "description": e.description,
        "startAt": iso(e.start_at),
        "endAt": iso(e.end_at),
        "status": e.status,
        "resultsReleased": e.results_released,
        "createdAt": iso(e.created_at),
    }
    data.update(extra)
    return data


def present_position(p, with_candidates=False, active_only=False):
    data = {
        "id": str(p.id),
        "electionId": str(p.election_id),
        "name": p.name,
        "description": p.description,
        "displayOrder": p.display_order,
    }
    if with_candidates:
        cands = p.candidates.all()
        if active_only:
            cands = [c for c in cands if c.is_active]
        data["candidates"] = [present_candidate(c) for c in cands]
    return data


def present_candidate(c):
    return {
        "id": str(c.id),
        "positionId": str(c.position_id),
        "name": c.name,
        "bio": c.bio,
        "photoUrl": c.photo_url,
        "isActive": c.is_active,
    }
