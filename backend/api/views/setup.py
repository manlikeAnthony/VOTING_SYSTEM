"""Positions, candidates and eligibility."""
from django.db import IntegrityError, transaction
from django.db.models import Exists, Max, OuterRef
from rest_framework.views import APIView

from ..errors import APIError
from ..models import (
    Candidate, Election, ElectionStatus, Participation, Position, Role, User, VoterEligibility,
)
from ..permissions import IsAdmin
from ..serializers import (
    CandidateInputSerializer, EligibilityInputSerializer, PositionInputSerializer,
    present_candidate, present_position,
)
from ..services.elections import ensure_editable
from ..utils import created, get_election, iso, no_content, ok


def _locked_position(position_id):
    """Load a position and lock its election row (call inside transaction.atomic)."""
    try:
        position = Position.objects.get(pk=position_id)
    except Position.DoesNotExist:
        raise APIError(404, "NOT_FOUND", "Position not found.")
    election = get_election(position.election_id, lock=True)
    return position, election


def _locked_candidate(candidate_id):
    try:
        candidate = Candidate.objects.select_related("position").get(pk=candidate_id)
    except Candidate.DoesNotExist:
        raise APIError(404, "NOT_FOUND", "Candidate not found.")
    election = get_election(candidate.position.election_id, lock=True)
    return candidate, election


# ------------------------------------------------------------ positions ----
class PositionListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, election_id):
        e = get_election(election_id)
        return ok([present_position(p) for p in e.positions.all()])

    def post(self, request, election_id):
        s = PositionInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        try:
            with transaction.atomic():
                e = get_election(election_id, lock=True)
                ensure_editable(e)
                order = d.get("displayOrder")
                if order is None:
                    order = (e.positions.aggregate(m=Max("display_order"))["m"] or 0) + 1
                p = Position.objects.create(
                    election=e, name=d["name"].strip(), description=d.get("description", ""), display_order=order
                )
        except IntegrityError:
            raise APIError(409, "POSITION_EXISTS", "A position with this name already exists in the election.")
        return created(present_position(p))


class PositionDetailView(APIView):
    permission_classes = [IsAdmin]

    def put(self, request, position_id):
        s = PositionInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        try:
            with transaction.atomic():
                p, e = _locked_position(position_id)
                ensure_editable(e)
                p.name, p.description = d["name"].strip(), d.get("description", "")
                if "displayOrder" in d:
                    p.display_order = d["displayOrder"]
                p.save()
        except IntegrityError:
            raise APIError(409, "POSITION_EXISTS", "A position with this name already exists in the election.")
        return ok(present_position(p))

    def delete(self, request, position_id):
        with transaction.atomic():
            p, e = _locked_position(position_id)
            ensure_editable(e)
            p.delete()
        return no_content()


# ----------------------------------------------------------- candidates ----
class CandidateListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, position_id):
        try:
            p = Position.objects.get(pk=position_id)
        except Position.DoesNotExist:
            raise APIError(404, "NOT_FOUND", "Position not found.")
        return ok([present_candidate(c) for c in p.candidates.all()])

    def post(self, request, position_id):
        s = CandidateInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        with transaction.atomic():
            p, e = _locked_position(position_id)
            ensure_editable(e)
            c = Candidate.objects.create(
                position=p, name=d["name"].strip(), bio=d.get("bio", ""),
                photo_url=d.get("photoUrl") or None, is_active=d.get("isActive", True),
            )
        return created(present_candidate(c))


class CandidateDetailView(APIView):
    permission_classes = [IsAdmin]

    def put(self, request, candidate_id):
        s = CandidateInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        with transaction.atomic():
            c, e = _locked_candidate(candidate_id)
            ensure_editable(e)
            c.name, c.bio = d["name"].strip(), d.get("bio", "")
            c.photo_url = d.get("photoUrl") or None
            if "isActive" in d:
                c.is_active = d["isActive"]
            c.save()
        return ok(present_candidate(c))

    def delete(self, request, candidate_id):
        with transaction.atomic():
            c, e = _locked_candidate(candidate_id)
            ensure_editable(e)
            c.delete()
        return no_content()


# ----------------------------------------------------------- eligibility ----
class EligibilityListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, election_id):
        e = get_election(election_id)
        rows = (
            VoterEligibility.objects.filter(election=e)
            .select_related("voter")
            .annotate(voted=Exists(Participation.objects.filter(election=e, voter=OuterRef("voter"))))
            .order_by("voter__name")
        )
        voters = [
            {
                "voterId": str(r.voter_id), "name": r.voter.name, "email": r.voter.email,
                "matricNumber": r.voter.matric_number, "grantedAt": iso(r.granted_at), "hasVoted": r.voted,
            }
            for r in rows
        ]
        # Participation status only. Never any vote choices.
        return ok({
            "eligibleCount": len(voters),
            "votedCount": sum(1 for v in voters if v["hasVoted"]),
            "voters": voters,
        })

    def post(self, request, election_id):
        s = EligibilityInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        voter_id = s.validated_data["voterId"]
        try:
            with transaction.atomic():
                e = get_election(election_id, lock=True)
                if e.status == ElectionStatus.COMPLETED:
                    raise APIError(409, "ELECTION_LOCKED", "Eligibility cannot change after the election is completed.")
                try:
                    voter = User.objects.get(pk=voter_id, role=Role.VOTER)
                except User.DoesNotExist:
                    raise APIError(404, "NOT_FOUND", "Voter not found.")
                if not voter.is_active:
                    raise APIError(422, "VOTER_INACTIVE", "Inactive voters cannot be made eligible.")
                with transaction.atomic():
                    VoterEligibility.objects.create(election=e, voter=voter, granted_by=request.user)
        except IntegrityError:
            raise APIError(409, "ALREADY_ELIGIBLE", "This voter is already eligible for the election.")
        return created({"electionId": str(election_id), "voterId": str(voter_id)})


class EligibilityDetailView(APIView):
    permission_classes = [IsAdmin]

    def delete(self, request, election_id, voter_id):
        with transaction.atomic():
            e = get_election(election_id, lock=True)
            try:
                row = VoterEligibility.objects.get(election=e, voter_id=voter_id)
            except VoterEligibility.DoesNotExist:
                raise APIError(404, "NOT_FOUND", "Eligibility record not found.")
            if e.status in (ElectionStatus.ACTIVE, ElectionStatus.COMPLETED):
                raise APIError(409, "ELECTION_LOCKED", "Eligibility cannot be revoked once voting has started.")
            if Participation.objects.filter(election=e, voter_id=voter_id).exists():
                raise APIError(409, "ALREADY_VOTED", "This voter has already voted.")
            row.delete()
        return no_content()
