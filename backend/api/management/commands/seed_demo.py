from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from api.models import (
    Candidate, Election, Position, Role, User, VoterEligibility,
)

DEMO_PASSWORD = "Voter12345"


class Command(BaseCommand):
    help = "Create demo voters and a DRAFT election (2 positions x 2 candidates). Requires an admin."

    @transaction.atomic
    def handle(self, *args, **options):
        admin = User.objects.filter(role=Role.ADMIN).first()
        if not admin:
            raise CommandError("Run `python manage.py seed_admin` first.")
        voters = []
        for i, name in enumerate(["Ada Lovelace", "Alan Turing", "Grace Hopper"], start=1):
            v = User.objects.filter(email=f"voter{i}@example.edu").first() or User.objects.create_user(
                email=f"voter{i}@example.edu", password=DEMO_PASSWORD, name=name,
                matric_number=f"DEMO/{i:03d}", role=Role.VOTER,
            )
            voters.append(v)
        now = timezone.now()
        e = Election.objects.create(
            title="Demo Departmental Election", description="Seeded demo election.",
            start_at=now - timedelta(hours=1), end_at=now + timedelta(days=1), created_by=admin,
        )
        for order, (pos, cands) in enumerate(
            [("President", ["Amy", "Bola"]), ("Secretary", ["John", "Chioma"])], start=1
        ):
            p = Position.objects.create(election=e, name=pos, display_order=order)
            for c in cands:
                Candidate.objects.create(position=p, name=c)
        for v in voters[:2]:
            VoterEligibility.objects.create(election=e, voter=v, granted_by=admin)
        self.stdout.write(self.style.SUCCESS(
            f"Demo election {e.id} created (DRAFT). Voters voter1-3@example.edu / {DEMO_PASSWORD}; "
            "voter1 & voter2 are eligible. Open it via POST /api/v1/elections/<id>/open."
        ))
