from django.db.models import Count

from ..errors import APIError
from ..models import BallotSelection, ElectionStatus, Role, VoterEligibility


def _pct(part, whole):
    return round(100.0 * part / whole, 2) if whole else 0.0


def ensure_results_visible(election, user):
    """ADMIN: once COMPLETED. VOTER: eligible + COMPLETED + released."""
    if election.status != ElectionStatus.COMPLETED:
        raise APIError(409, "RESULTS_NOT_AVAILABLE", "Results are not available until the election is completed.")
    if user.role == Role.VOTER:
        if not VoterEligibility.objects.filter(election=election, voter=user).exists():
            raise APIError(403, "NOT_ELIGIBLE", "You are not eligible for this election.")
        if not election.results_released:
            raise APIError(409, "RESULTS_NOT_AVAILABLE", "Results have not been released yet.")


def election_stats(election):
    eligible = election.eligibilities.count()
    submitted = election.participations.count()
    return {
        "electionId": str(election.id),
        "status": election.status,
        "eligibleVoters": eligible,
        "submittedBallots": submitted,
        "turnoutPercent": _pct(submitted, eligible),
    }


def compute_results(election):
    """Aggregate counts only. No voter-to-candidate mapping exists or is returned (FR-30)."""
    counts = dict(
        BallotSelection.objects.filter(ballot__election=election)
        .values("candidate_id")
        .annotate(n=Count("id"))
        .values_list("candidate_id", "n")
    )
    positions_out = []
    for p in election.positions.prefetch_related("candidates"):
        cands = [c for c in p.candidates.all() if c.is_active or counts.get(c.id)]
        total = sum(counts.get(c.id, 0) for c in cands)
        rows = [
            {
                "candidateId": str(c.id),
                "name": c.name,
                "votes": counts.get(c.id, 0),
                "percentage": _pct(counts.get(c.id, 0), total),
            }
            for c in cands
        ]
        rows.sort(key=lambda r: (-r["votes"], r["name"]))
        positions_out.append(
            {"positionId": str(p.id), "name": p.name, "totalVotes": total, "candidates": rows}
        )
    stats = election_stats(election)
    return {
        "electionId": str(election.id),
        "title": election.title,
        "status": election.status,
        "totalBallots": election.ballots.count(),
        "eligibleVoters": stats["eligibleVoters"],
        "turnoutPercent": stats["turnoutPercent"],
        "positions": positions_out,
    }
