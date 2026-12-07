from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.models import Role, User


PASSWORD = "admincastit@1"
ACCOUNTS = (
    ("oreelijah33@gmail.com", "Oree Elijah", Role.ADMIN, None),
    ("onyejesichibuike@gmail.com", "Onyejesi Chibuike", Role.VOTER, "SEED/002"),
    ("oloyeMaxwell@gmail.com", "Oloye Maxwell", Role.VOTER, "SEED/003"),
)


class Command(BaseCommand):
    help = "Create or refresh the three CastIt development accounts for each app role."

    @transaction.atomic
    def handle(self, *args, **options):
        for email, name, role, matric_number in ACCOUNTS:
            user = User.objects.filter(email=email.lower()).first()
            if user and user.role != role:
                raise CommandError(
                    f"{email} already has role {user.role}; expected {role}. No accounts were changed."
                )

        for email, name, role, matric_number in ACCOUNTS:
            user = User.objects.filter(email=email.lower()).first()
            if user:
                user.name = name
                user.set_password(PASSWORD)
                user.is_active = True
                user.save(update_fields=["name", "password", "is_active", "updated_at"])
                action = "Updated"
            else:
                User.objects.create_user(
                    email=email,
                    password=PASSWORD,
                    name=name,
                    role=role,
                    matric_number=matric_number,
                )
                action = "Created"
            self.stdout.write(f"{action} {role.lower()} account: {email}")

        self.stdout.write(self.style.SUCCESS("CastIt role accounts are ready. Password: " + PASSWORD))
