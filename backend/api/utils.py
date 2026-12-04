from datetime import timezone as dt_timezone

from rest_framework import status
from rest_framework.response import Response

from .errors import APIError
from .models import Election


def iso(dt):
    """ISO 8601, UTC, 'Z' suffix."""
    if dt is None:
        return None
    return dt.astimezone(dt_timezone.utc).isoformat().replace("+00:00", "Z")


def ok(data, status_code=status.HTTP_200_OK):
    return Response({"data": data}, status=status_code)


def created(data):
    return ok(data, status.HTTP_201_CREATED)


def no_content():
    return Response(status=status.HTTP_204_NO_CONTENT)


def get_election(election_id, lock=False):
    """Fetch an election or raise 404. lock=True takes a row lock (inside a transaction)."""
    qs = Election.objects.all()
    if lock:
        qs = qs.select_for_update()
    try:
        return qs.get(pk=election_id)
    except Election.DoesNotExist:
        raise APIError(404, "NOT_FOUND", "Election not found.")
