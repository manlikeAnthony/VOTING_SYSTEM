"""Election lifecycle rules: DRAFT -> SCHEDULED -> ACTIVE -> COMPLETED."""
from django.db import transaction
from django.utils import timezone

from ..errors import APIError
from ..models import ElectionStatus
from ..utils import get_election

EDITABLE = (ElectionStatus.DRAFT, ElectionStatus.SCHEDULED)


def ensure_editable(election):
    """FR-12 / FR-17: no structural change once the election is ACTIVE or COMPLETED."""
    if election.status not in EDITABLE:
        raise APIError(
            409, "ELECTION_LOCKED",
            "This election can no longer be changed because voting has started or finished.",
        )


def readiness_problems(election):
    """FR-10: at least one position, and >= 2 active candidates in every position."""
    problems = []
    positions = list(election.positions.prefetch_related("candidates"))
    if not positions:
        problems.append("The election has no positions.")
    for p in positions:
        n = sum(1 for c in p.candidates.all() if c.is_active)
        if n < 2:
            problems.append(f'Position "{p.name}" needs at least 2 active candidates (has {n}).')
    return problems


def _require_ready(election):
    problems = readiness_problems(election)
    if problems:
        raise APIError(409, "ELECTION_NOT_READY", "The election is not fully configured.", problems)


def schedule(election_id):
    with transaction.atomic():
        e = get_election(election_id, lock=True)
        if e.status != ElectionStatus.DRAFT:
            raise APIError(409, "INVALID_STATE_TRANSITION", "Only a DRAFT election can be scheduled.")
        _require_ready(e)
        e.status = ElectionStatus.SCHEDULED
        e.save(update_fields=["status"])
        return e


def open_election(election_id):
    with transaction.atomic():
        e = get_election(election_id, lock=True)
        if e.status not in EDITABLE:
            raise APIError(409, "INVALID_STATE_TRANSITION", "Only a DRAFT or SCHEDULED election can be opened.")
        _require_ready(e)
        if e.end_at <= timezone.now():
            raise APIError(409, "ELECTION_WINDOW_PASSED", "The election's end time has already passed; edit endAt first.")
        e.status = ElectionStatus.ACTIVE
        e.save(update_fields=["status"])
        return e


def close_election(election_id, release_results=True):
    with transaction.atomic():
        e = get_election(election_id, lock=True)
        if e.status != ElectionStatus.ACTIVE:
            raise APIError(409, "INVALID_STATE_TRANSITION", "Only an ACTIVE election can be closed.")
        e.status = ElectionStatus.COMPLETED
        e.results_released = bool(release_results)
        e.save(update_fields=["status", "results_released"])
        return e


def release_results(election_id):
    with transaction.atomic():
        e = get_election(election_id, lock=True)
        if e.status != ElectionStatus.COMPLETED:
            raise APIError(409, "INVALID_STATE_TRANSITION", "Results can only be released for a COMPLETED election.")
        e.results_released = True
        e.save(update_fields=["results_released"])
        return e
