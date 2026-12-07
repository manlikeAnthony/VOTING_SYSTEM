"""Ballot retrieval and the critical transactional ballot submission (7.2)."""
import secrets

from django.db import IntegrityError, transaction
from django.utils import timezone

from ..errors import APIError
from ..models import (
    Ballot, BallotSelection, Candidate, Election, ElectionStatus,
    Participation, Position, VoterEligibility,
)


def _visible_election(election_id):
    """Voters never see DRAFT elections; unknown ids are 404."""
    e = Election.objects.filter(pk=election_id).exclude(status=ElectionStatus.DRAFT).first()
    if not e:
        raise APIError(404, "NOT_FOUND", "Election not found.")
    return e


def _require_eligible(election, user):
    if not VoterEligibility.objects.filter(election=election, voter=user).exists():
        raise APIError(403, "NOT_ELIGIBLE", "You are not eligible to vote in this election.")


def _in_window(election, now=None):
    now = now or timezone.now()
    return election.status == ElectionStatus.ACTIVE and election.start_at <= now <= election.end_at


def _require_open(election, now=None):
    if not _in_window(election, now):
        raise APIError(409, "ELECTION_NOT_ACTIVE", "This election is not currently accepting votes.")


def has_voted(election, user):
    return Participation.objects.filter(election=election, voter=user).exists()


def get_ballot_definition(user, election_id):
    from ..serializers import present_position

    e = _visible_election(election_id)
    _require_eligible(e, user)
    if e.status == ElectionStatus.COMPLETED:
        raise APIError(409, "ELECTION_NOT_ACTIVE", "This election has ended. See the results page.")
    if has_voted(e, user):
        raise APIError(409, "ALREADY_VOTED", "A ballot has already been submitted for this election.")
    positions = e.positions.prefetch_related("candidates")
    from ..serializers import present_election

    return {
        "election": present_election(e),
        "canVote": _in_window(e),
        "positions": [present_position(p, with_candidates=True, active_only=True) for p in positions],
    }


def get_status(user, election_id):
    e = _visible_election(election_id)
    _require_eligible(e, user)
    p = Participation.objects.filter(election=e, voter=user).first()
    data = {"hasVoted": p is not None}
    if p:
        data["submittedAt"] = p.submitted_at
    return data


def _validate_selections(election, selections):
    position_ids = set(election.positions.values_list("id", flat=True))
    chosen, seen = {}, set()
    for s in selections:
        pid, cid = s["positionId"], s["candidateId"]
        if pid in seen:
            raise APIError(422, "DUPLICATE_POSITION_SELECTION", "Only one selection is allowed per position.")
        seen.add(pid)
        if pid not in position_ids:
            raise APIError(422, "INVALID_SELECTION", "A selection refers to a position outside this election.")
        chosen[pid] = cid
    missing = position_ids - seen
    if missing:
        raise APIError(
            422, "INCOMPLETE_BALLOT", "You must select one candidate for every position.",
            {"missingPositionIds": sorted(str(m) for m in missing)},
        )
    # Candidate must be active AND belong to exactly that position (FR-18).
    valid = dict(
        Candidate.objects.filter(id__in=chosen.values(), is_active=True, position__election=election)
        .values_list("id", "position_id")
    )
    for pid, cid in chosen.items():
        if valid.get(cid) != pid:
            raise APIError(422, "INVALID_CANDIDATE_FOR_POSITION", "A selected candidate does not belong to that position.")
    return chosen


def submit_ballot(user, election_id, selections):
    # Identity is ALWAYS the authenticated user; nothing voter-related comes from the body.
    e = _visible_election(election_id)
    _require_eligible(e, user)
    _require_open(e)
    if has_voted(e, user):
        raise APIError(409, "ALREADY_VOTED", "A ballot has already been submitted for this election.")
    chosen = _validate_selections(e, selections)

    now = timezone.now()
    with transaction.atomic():
        # Lock the election row so a concurrent close/edit can't slip between check and write.
        locked = Election.objects.select_for_update().get(pk=e.pk)
        _require_open(locked, now)

        try:
            with transaction.atomic():  # savepoint: a failed insert must not poison the outer txn
                Participation.objects.create(election=locked, voter=user, submitted_at=now)
        except IntegrityError:
            # Unique (election_id, voter_id): the final guard against concurrent double-submit.
            raise APIError(409, "ALREADY_VOTED", "A ballot has already been submitted for this election.")

        ballot = Ballot.objects.create(
            election=locked,
            receipt_id="rcpt_" + secrets.token_hex(8),
            # Coarsened timestamp: stops the exact participation time matching a ballot row.
            submitted_at=now.replace(minute=0, second=0, microsecond=0),
        )
        BallotSelection.objects.bulk_create(
            [BallotSelection(ballot=ballot, position_id=pid, candidate_id=cid) for pid, cid in chosen.items()]
        )
    return {
        "receiptId": ballot.receipt_id,
        "submittedAt": now,
        "message": "Your ballot was submitted successfully.",
    }
