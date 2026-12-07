from django.db.models import Count, Exists, OuterRef
from rest_framework.views import APIView

from ..models import Election, ElectionStatus, Participation
from ..permissions import IsVoter
from ..serializers import BallotInputSerializer, present_election
from ..services import voting as svc
from ..utils import created, iso, ok


class VoterElectionListView(APIView):
    permission_classes = [IsVoter]

    def get(self, request):
        # Voter identity is request.user only. No voterId parameter is ever read.
        qs = (
            Election.objects.filter(eligibilities__voter=request.user)
            .exclude(status=ElectionStatus.DRAFT)
            .annotate(voted=Exists(Participation.objects.filter(election=OuterRef("pk"), voter=request.user)))
            .annotate(
                eligible_count=Count("eligibilities", distinct=True),
                participation_count=Count("participations", distinct=True),
            )
            .order_by("-start_at")
        )
        return ok([
            present_election(
                e, hasVoted=e.voted, canVote=svc._in_window(e) and not e.voted,
                resultsAvailable=e.status == ElectionStatus.COMPLETED and e.results_released,
                turnoutPercent=round(100.0 * e.participation_count / e.eligible_count, 2)
                if e.eligible_count else 0.0,
            )
            for e in qs
        ])


class VoterBallotView(APIView):
    permission_classes = [IsVoter]

    def get(self, request, election_id):
        return ok(svc.get_ballot_definition(request.user, election_id))


class VoterStatusView(APIView):
    permission_classes = [IsVoter]

    def get(self, request, election_id):
        data = svc.get_status(request.user, election_id)
        if "submittedAt" in data:
            data["submittedAt"] = iso(data["submittedAt"])
        return ok(data)


class SubmitBallotView(APIView):
    permission_classes = [IsVoter]

    def post(self, request, election_id):
        s = BallotInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        receipt = svc.submit_ballot(request.user, election_id, s.validated_data["selections"])
        receipt["submittedAt"] = iso(receipt["submittedAt"])
        return created(receipt)
