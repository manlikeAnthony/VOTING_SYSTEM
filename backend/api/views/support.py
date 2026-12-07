from django.conf import settings
from django.core.mail import send_mail
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ..errors import APIError
from ..models import Election
from ..permissions import IsVoter
from ..serializers import SupportMessageSerializer
from ..utils import ok


class ContactSupportView(APIView):
    permission_classes = [IsVoter]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "support"

    def post(self, request):
        s = SupportMessageSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        if not settings.SUPPORT_EMAIL:
            raise APIError(503, "SUPPORT_UNAVAILABLE", "Support email is not configured.")

        data = s.validated_data
        election_title = None
        election_id = data.get("electionId")
        if election_id:
            election = Election.objects.filter(
                pk=election_id, eligibilities__voter=request.user
            ).first()
            if election is None:
                raise APIError(404, "NOT_FOUND", "Election not found.")
            election_title = election.title

        body = (
            f"From: {request.user.name} <{request.user.email}>\n"
            f"Topic: {data['topic']}\n"
            f"Election: {election_title or 'Not specified'}\n\n"
            f"{data['message']}"
        )
        send_mail(
            "CastIt support request",
            body,
            settings.DEFAULT_FROM_EMAIL,
            [settings.SUPPORT_EMAIL],
            fail_silently=False,
        )
        return ok({"message": "Your support message has been sent."})
