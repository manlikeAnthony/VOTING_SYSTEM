import os

from django.core.management.base import BaseCommand, CommandError

from api.models import Role, User


class Command(BaseCommand):
    help = "Create (or update the password of) the initial ADMIN. Reads ADMIN_* env vars or flags."

    def add_arguments(self, parser):
        parser.add_argument("--name", default=os.environ.get("ADMIN_NAME", "System Administrator"))
        parser.add_argument("--email", default=os.environ.get("ADMIN_EMAIL"))
        parser.add_argument("--password", default=os.environ.get("ADMIN_PASSWORD"))

    def handle(self, *args, **o):
        if not o["email"] or not o["password"]:
            raise CommandError("Provide --email/--password or ADMIN_EMAIL/ADMIN_PASSWORD.")
        if len(o["password"]) < 8:
            raise CommandError("Password must be at least 8 characters.")
        email = o["email"].strip().lower()
        user = User.objects.filter(email=email).first()
        if user and user.role != Role.ADMIN:
            raise CommandError("That email belongs to a non-admin account.")
        if user:
            user.set_password(o["password"])
            user.is_active = True
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Updated admin {email}"))
        else:
            User.objects.create_user(email=email, password=o["password"], name=o["name"], role=Role.ADMIN)
            self.stdout.write(self.style.SUCCESS(f"Created admin {email}"))
