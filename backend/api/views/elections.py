from django.db import transaction
from django.db.models import Count
from rest_framework.views import APIView

from ..errors import APIError
from ..models import (
    Election, ElectionStatus, Participation, Position, Role, User, VoterEligibility,
)
from ..permissions import IsAdmin
from ..serializers import (
    ElectionCreateSerializer, ElectionInputSerializer, present_candidate, present_election,
    present_position,
)
from ..services import elections as svc
from ..services.results import election_stats
from ..utils import created, get_election, no_content, ok


def _counts(e):
    return {
        "eligibleCount": e.eligibilities.count(),
        "participationCount": e.participations.count(),
    }


class ElectionListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = Election.objects.annotate(
            eligible_count=Count("eligibilities", distinct=True),
            participation_count=Count("participations", distinct=True),
        )
        status = request.query_params.get("status")
        if status:
            if status not in ElectionStatus.values:
                raise APIError(400, "VALIDATION_ERROR", f"status must be one of {ElectionStatus.values}.")
            qs = qs.filter(status=status)
        return ok([
            present_election(e, eligibleCount=e.eligible_count, participationCount=e.participation_count)
            for e in qs[:500]
        ])

    def post(self, request):
        s = ElectionCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        voter_ids = d.get("eligibleVoterIds", [])
        all_active_voters = d["allActiveVoters"]
        if all_active_voters and voter_ids:
            raise APIError(400, "VALIDATION_ERROR", "Choose all active voters or an explicit voter list, not both.")
        if len(set(voter_ids)) != len(voter_ids):
            raise APIError(400, "VALIDATION_ERROR", "eligibleVoterIds must not contain duplicates.")
        with transaction.atomic():
            e = Election.objects.create(
                title=d["title"].strip(), description=d.get("description", ""),
                start_at=d["startAt"], end_at=d["endAt"], created_by=request.user,
            )
            positions = [
                Position(election=e, name=name.strip(), display_order=index)
                for index, name in enumerate(d.get("positions", []))
            ]
            Position.objects.bulk_create(positions)
            if all_active_voters:
                voters = User.objects.filter(role=Role.VOTER, is_active=True)
            elif voter_ids:
                voters = list(User.objects.filter(pk__in=voter_ids, role=Role.VOTER, is_active=True))
                if len(voters) != len(voter_ids):
                    raise APIError(422, "INVALID_VOTER", "All eligible voters must be active voter accounts.")
            else:
                voters = []
            if voters:
                VoterEligibility.objects.bulk_create([
                    VoterEligibility(election=e, voter=voter, granted_by=request.user)
                    for voter in voters
                ])
        return created(present_election(
            e, positions=[present_position(position) for position in positions]
        ))


class ElectionDetailView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, election_id):
        e = get_election(election_id)
        positions = e.positions.prefetch_related("candidates")
        return ok(present_election(
            e, **_counts(e),
            positions=[present_position(p, with_candidates=True) for p in positions],
        ))

    def put(self, request, election_id):
        s = ElectionInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        with transaction.atomic():
            e = get_election(election_id, lock=True)
            svc.ensure_editable(e)
            e.title, e.description = d["title"].strip(), d.get("description", "")
            e.start_at, e.end_at = d["startAt"], d["endAt"]
            e.save()
        return ok(present_election(e))

    def delete(self, request, election_id):
        with transaction.atomic():
            e = get_election(election_id, lock=True)
            if e.status != ElectionStatus.DRAFT:
                raise APIError(409, "ELECTION_LOCKED", "Only a DRAFT election can be deleted.")
            if e.ballots.exists() or e.participations.exists():
                raise APIError(409, "ELECTION_HAS_RECORDS", "This election has ballots or participation records.")
            e.delete()
        return no_content()


class ElectionScheduleView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, election_id):
        return ok(present_election(svc.schedule(election_id)))


class ElectionOpenView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, election_id):
        return ok(present_election(svc.open_election(election_id)))


class ElectionCloseView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, election_id):
        # Optional body {"releaseResults": false} keeps results hidden from voters for now.
        release = True
        if isinstance(request.data, dict) and "releaseResults" in request.data:
            if not isinstance(request.data["releaseResults"], bool):
                raise APIError(400, "VALIDATION_ERROR", "releaseResults must be a boolean.")
            release = request.data["releaseResults"]
        return ok(present_election(svc.close_election(election_id, release)))


class ElectionReleaseResultsView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, election_id):
        return ok(present_election(svc.release_results(election_id)))


class ElectionStatsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, election_id):
        return ok(election_stats(get_election(election_id)))


class AdminDashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        by_status = {s: 0 for s in ElectionStatus.values}
        for row in Election.objects.values("status").annotate(n=Count("id")):
            by_status[row["status"]] = row["n"]
        active = Election.objects.filter(status=ElectionStatus.ACTIVE).annotate(
            participation_count=Count("participations", distinct=True),
            eligible_count=Count("eligibilities", distinct=True),
        )
        recent = Election.objects.all()[:5]
        return ok({
            "totalVoters": User.objects.filter(role=Role.VOTER).count(),
            "activeVoters": User.objects.filter(role=Role.VOTER, is_active=True).count(),
            "electionsByStatus": by_status,
            "activeElections": [
                present_election(e, eligibleCount=e.eligible_count, participationCount=e.participation_count)
                for e in active
            ],
            "participationCount": Participation.objects.count(),
            "recentElections": [present_election(e) for e in recent],
        })
