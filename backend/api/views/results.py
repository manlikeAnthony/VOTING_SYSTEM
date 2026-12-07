from rest_framework.views import APIView

from ..models import ElectionStatus, Role
from ..errors import APIError
from ..services.results import compute_results, ensure_results_visible
from ..utils import get_election, ok


class ElectionResultsView(APIView):
    """ADMIN after completion; eligible VOTER after completion AND release."""

    def get(self, request, election_id):
        e = get_election(election_id)
        if request.user.role == Role.VOTER and e.status == ElectionStatus.DRAFT:
            raise APIError(404, "NOT_FOUND", "Election not found.")
        ensure_results_visible(e, request.user)
        return ok(compute_results(e))
