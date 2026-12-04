import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models import F, Q


class Role(models.TextChoices):
    ADMIN = "ADMIN", "Admin"
    VOTER = "VOTER", "Voter"


class ElectionStatus(models.TextChoices):
    DRAFT = "DRAFT", "Draft"
    SCHEDULED = "SCHEDULED", "Scheduled"
    ACTIVE = "ACTIVE", "Active"
    COMPLETED = "COMPLETED", "Completed"


class UserManager(BaseUserManager):
    def create_user(self, email, password, **extra):
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save()
        return user


class User(AbstractBaseUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    # Stored lower-cased (see save) so UNIQUE(email) behaves as UNIQUE(lower(email)).
    email = models.EmailField(max_length=255, unique=True)
    matric_number = models.CharField(max_length=50, unique=True, null=True, blank=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.VOTER)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]
    objects = UserManager()

    def save(self, *args, **kwargs):
        self.email = (self.email or "").strip().lower()
        if self.matric_number is not None:
            self.matric_number = self.matric_number.strip() or None
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.email} ({self.role})"


class Election(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    start_at = models.DateTimeField()
    end_at = models.DateTimeField()
    status = models.CharField(
        max_length=10, choices=ElectionStatus.choices, default=ElectionStatus.DRAFT
    )
    results_released = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name="created_elections")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(condition=Q(start_at__lt=F("end_at")), name="election_start_before_end"),
        ]


class Position(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    election = models.ForeignKey(Election, on_delete=models.CASCADE, related_name="positions")
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True, default="")
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "name"]
        constraints = [
            models.UniqueConstraint(fields=["election", "name"], name="uniq_position_name_per_election"),
        ]


class Candidate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    position = models.ForeignKey(Position, on_delete=models.CASCADE, related_name="candidates")
    name = models.CharField(max_length=150)
    bio = models.TextField(blank=True, default="")
    photo_url = models.URLField(max_length=500, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name", "id"]


class VoterEligibility(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    election = models.ForeignKey(Election, on_delete=models.CASCADE, related_name="eligibilities")
    voter = models.ForeignKey(User, on_delete=models.CASCADE, related_name="eligibilities")
    granted_at = models.DateTimeField(auto_now_add=True)
    granted_by = models.ForeignKey(User, on_delete=models.PROTECT, related_name="+")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["election", "voter"], name="uniq_eligibility_election_voter"),
        ]


class Participation(models.Model):
    """Records THAT a voter voted. Holds no candidate selections."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    election = models.ForeignKey(Election, on_delete=models.CASCADE, related_name="participations")
    voter = models.ForeignKey(User, on_delete=models.PROTECT, related_name="participations")
    submitted_at = models.DateTimeField()

    class Meta:
        constraints = [
            # FR-26: the final guard against duplicate / concurrent submissions.
            models.UniqueConstraint(fields=["election", "voter"], name="uniq_participation_election_voter"),
        ]


class Ballot(models.Model):
    """One ballot. Deliberately has NO relation to a voter or to Participation."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    election = models.ForeignKey(Election, on_delete=models.CASCADE, related_name="ballots")
    receipt_id = models.CharField(max_length=40, unique=True)
    submitted_at = models.DateTimeField()  # coarsened (hour) to weaken timestamp correlation


class BallotSelection(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ballot = models.ForeignKey(Ballot, on_delete=models.CASCADE, related_name="selections")
    position = models.ForeignKey(Position, on_delete=models.PROTECT, related_name="+")
    candidate = models.ForeignKey(Candidate, on_delete=models.PROTECT, related_name="selections")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["ballot", "position"], name="uniq_selection_per_position"),
        ]
