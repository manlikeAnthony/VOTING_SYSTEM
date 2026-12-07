"""Covers the SRS Section 14 testing plan."""
from datetime import timedelta

from django.core.cache import cache
from django.core import mail
from django.db import IntegrityError, transaction
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase
from urllib.parse import parse_qs, urlparse

from .models import (
    Ballot, BallotSelection, Candidate, Election, Participation, Position, Role, User,
    VoterEligibility,
)

B = "/api/v1"
PW = "Passw0rd!123"


class Base(APITestCase):
    def setUp(self):
        cache.clear()  # reset login throttle between tests
        self.admin = User.objects.create_user(email="admin@example.edu", password=PW, name="Admin", role=Role.ADMIN)
        self.v1 = self.make_voter("v1")
        self.v2 = self.make_voter("v2")
        self.v3 = self.make_voter("v3")

    def make_voter(self, tag):
        return User.objects.create_user(
            email=f"{tag}@example.edu", password=PW, name=tag.upper(), matric_number=f"M/{tag}", role=Role.VOTER
        )

    def login(self, user):
        r = self.client.post(f"{B}/auth/login", {"email": user.email, "password": PW}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        return r.json()["data"]["accessToken"]

    def as_user(self, user):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.login(user)}")

    def anon(self):
        self.client.credentials()

    def build_election(self, status_open=True, grant=(), positions=2, cands=2):
        """Create election via the API as admin; returns (election_id, {position_id: [candidate_ids]})."""
        self.as_user(self.admin)
        now = timezone.now()
        r = self.client.post(f"{B}/elections", {
            "title": "Test Election", "description": "d",
            "startAt": (now - timedelta(hours=1)).isoformat(), "endAt": (now + timedelta(hours=5)).isoformat(),
        }, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        eid = r.json()["data"]["id"]
        layout = {}
        for i in range(positions):
            pr = self.client.post(f"{B}/elections/{eid}/positions", {"name": f"Pos{i}"}, format="json")
            self.assertEqual(pr.status_code, 201, pr.content)
            pid = pr.json()["data"]["id"]
            layout[pid] = []
            for j in range(cands):
                cr = self.client.post(f"{B}/positions/{pid}/candidates", {"name": f"C{i}{j}"}, format="json")
                self.assertEqual(cr.status_code, 201, cr.content)
                layout[pid].append(cr.json()["data"]["id"])
        for v in grant:
            gr = self.client.post(f"{B}/elections/{eid}/eligibility", {"voterId": str(v.id)}, format="json")
            self.assertEqual(gr.status_code, 201, gr.content)
        if status_open:
            r = self.client.post(f"{B}/elections/{eid}/open")
            self.assertEqual(r.status_code, 200, r.content)
        return eid, layout

    @staticmethod
    def ballot(layout, pick=0):
        return {"selections": [{"positionId": p, "candidateId": c[pick]} for p, c in layout.items()]}


class AuthTests(Base):
    def test_admin_and_voter_login(self):
        for u, role in ((self.admin, "ADMIN"), (self.v1, "VOTER")):
            r = self.client.post(f"{B}/auth/login", {"email": u.email, "password": PW}, format="json")
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()["data"]["user"]["role"], role)
            self.assertNotIn("password", str(r.json()).lower())

    def test_public_registration_creates_voter_and_returns_session(self):
        response = self.client.post(f"{B}/auth/register", {
            "name": "New Student",
            "email": " NewStudent@Example.edu ",
            "matricNumber": " M/new ",
            "password": "NewPassw0rd!",
        }, format="json")
        self.assertEqual(response.status_code, 201, response.content)
        data = response.json()["data"]
        user = User.objects.get(email="newstudent@example.edu")
        self.assertEqual(user.role, Role.VOTER)
        self.assertEqual(user.matric_number, "M/new")
        self.assertNotEqual(user.password, "NewPassw0rd!")
        self.assertEqual(data["user"]["role"], "VOTER")
        self.assertNotIn("password", str(data).lower())
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {data['accessToken']}")
        self.assertEqual(self.client.get(f"{B}/auth/me").status_code, 200)

    def test_public_registration_rejects_duplicate_identifiers_and_short_password(self):
        base = {
            "name": "New Student",
            "email": "new@example.edu",
            "matricNumber": "M/new",
            "password": "NewPassw0rd!",
        }
        duplicate_email = self.client.post(
            f"{B}/auth/register", {**base, "email": self.v1.email}, format="json"
        )
        duplicate_matric = self.client.post(
            f"{B}/auth/register", {**base, "matricNumber": self.v1.matric_number}, format="json"
        )
        short_password = self.client.post(
            f"{B}/auth/register", {**base, "password": "short"}, format="json"
        )
        self.assertEqual((duplicate_email.status_code, duplicate_email.json()["error"]["code"]), (409, "EMAIL_EXISTS"))
        self.assertEqual((duplicate_matric.status_code, duplicate_matric.json()["error"]["code"]), (409, "MATRIC_NUMBER_EXISTS"))
        self.assertEqual(short_password.status_code, 400)
        self.assertEqual(User.objects.filter(email="new@example.edu").count(), 0)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        FRONTEND_URL="https://castit.example.edu",
    )
    def test_password_reset_link_changes_password_and_does_not_disclose_unknown_users(self):
        response = self.client.post(f"{B}/auth/forgot-password", {
            "email": self.v1.email,
        }, format="json")
        unknown = self.client.post(f"{B}/auth/forgot-password", {
            "email": "unknown@example.edu",
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), unknown.json())
        self.assertEqual(len(mail.outbox), 1)

        reset_url = mail.outbox[0].body.splitlines()[-1]
        params = parse_qs(urlparse(reset_url).query)
        reset = self.client.post(f"{B}/auth/reset-password", {
            "uid": params["uid"][0],
            "token": params["token"][0],
            "newPassword": "NewPassw0rd!",
        }, format="json")
        self.assertEqual(reset.status_code, 200, reset.content)
        old_login = self.client.post(f"{B}/auth/login", {
            "email": self.v1.email, "password": PW,
        }, format="json")
        new_login = self.client.post(f"{B}/auth/login", {
            "email": self.v1.email, "password": "NewPassw0rd!",
        }, format="json")
        self.assertEqual(old_login.status_code, 401)
        self.assertEqual(new_login.status_code, 200)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        SUPPORT_EMAIL="support@example.edu",
    )
    def test_voter_support_message_is_emailed(self):
        self.as_user(self.v1)
        response = self.client.post(f"{B}/support/contact", {
            "topic": "Voting problem",
            "message": "I cannot open the ballot.",
        }, format="json")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn(self.v1.email, mail.outbox[0].body)
        self.assertIn("I cannot open the ballot.", mail.outbox[0].body)

    @override_settings(SUPPORT_EMAIL="")
    def test_voter_support_requires_mail_configuration(self):
        self.as_user(self.v1)
        response = self.client.post(f"{B}/support/contact", {
            "topic": "Voting problem",
            "message": "I cannot open the ballot.",
        }, format="json")
        self.assertEqual((response.status_code, response.json()["error"]["code"]), (503, "SUPPORT_UNAVAILABLE"))

    def test_wrong_credentials_generic(self):
        a = self.client.post(f"{B}/auth/login", {"email": self.v1.email, "password": "bad"}, format="json")
        b = self.client.post(f"{B}/auth/login", {"email": "nobody@x.edu", "password": "bad"}, format="json")
        self.assertEqual((a.status_code, b.status_code), (401, 401))
        self.assertEqual(a.json(), b.json())
        self.assertEqual(a.json()["error"]["code"], "INVALID_CREDENTIALS")

    def test_me_and_missing_token(self):
        self.assertEqual(self.client.get(f"{B}/auth/me").status_code, 401)
        self.as_user(self.v1)
        r = self.client.get(f"{B}/auth/me")
        self.assertEqual(r.json()["data"]["email"], "v1@example.edu")
        self.assertNotIn("password", r.json()["data"])

    def test_inactive_user_rejected_even_with_valid_token(self):
        self.as_user(self.v1)
        self.v1.is_active = False
        self.v1.save()
        self.assertEqual(self.client.get(f"{B}/auth/me").status_code, 401)
        self.anon()
        r = self.client.post(f"{B}/auth/login", {"email": self.v1.email, "password": PW}, format="json")
        self.assertEqual(r.status_code, 401)

    def test_login_rate_limited(self):
        for _ in range(10):
            self.client.post(f"{B}/auth/login", {"email": "x@x.edu", "password": "bad"}, format="json")
        r = self.client.post(f"{B}/auth/login", {"email": "x@x.edu", "password": "bad"}, format="json")
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json()["error"]["code"], "RATE_LIMITED")

    def test_password_is_hashed(self):
        self.assertTrue(self.v1.password.startswith("bcrypt_sha256$"))

    def test_garbage_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not.a.jwt")
        self.assertEqual(self.client.get(f"{B}/auth/me").status_code, 401)


class RoleAndVoterMgmtTests(Base):
    def test_voter_cannot_create_election(self):
        self.as_user(self.v1)
        r = self.client.post(f"{B}/elections", {
            "title": "x", "startAt": "2030-01-01T00:00:00Z", "endAt": "2030-01-02T00:00:00Z"}, format="json")
        self.assertEqual(r.status_code, 403)
        self.assertEqual(Election.objects.count(), 0)

    def test_voter_cannot_access_admin_voters(self):
        self.as_user(self.v1)
        self.assertEqual(self.client.get(f"{B}/admin/voters").status_code, 403)

    def test_admin_cannot_submit_ballot(self):
        eid, layout = self.build_election(grant=[self.v1])
        r = self.client.post(f"{B}/elections/{eid}/ballots", self.ballot(layout), format="json")
        self.assertEqual(r.status_code, 403)

    def test_create_voter_and_duplicates(self):
        self.as_user(self.admin)
        body = {"name": "New", "email": "New@Example.edu", "matricNumber": "M/new", "temporaryPassword": "tempPass123"}
        r = self.client.post(f"{B}/admin/voters", body, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()["data"]["email"], "new@example.edu")
        self.assertNotIn("password", str(r.json()).lower())
        u = User.objects.get(email="new@example.edu")
        self.assertNotEqual(u.password, "tempPass123")
        self.assertEqual(self.client.post(f"{B}/admin/voters", {**body, "matricNumber": "M/other"}, format="json").status_code, 409)
        r = self.client.post(f"{B}/admin/voters", {**body, "email": "other@example.edu"}, format="json")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "MATRIC_NUMBER_EXISTS"))
        self.assertEqual(User.objects.filter(role=Role.VOTER).count(), 4)

    def test_voter_update_status_and_search(self):
        self.as_user(self.admin)
        r = self.client.patch(f"{B}/admin/voters/{self.v1.id}/status", {"isActive": False}, format="json")
        self.assertEqual(r.json()["data"]["isActive"], False)
        r = self.client.get(f"{B}/admin/voters?active=false")
        self.assertEqual([v["email"] for v in r.json()["data"]], ["v1@example.edu"])
        r = self.client.get(f"{B}/admin/voters?search=v2")
        self.assertEqual(len(r.json()["data"]), 1)
        r = self.client.put(f"{B}/admin/voters/{self.v2.id}", {
            "name": "Renamed", "email": "v1@example.edu", "matricNumber": "M/v2"}, format="json")
        self.assertEqual(r.status_code, 409)

    def test_admin_account_not_manageable_as_voter(self):
        self.as_user(self.admin)
        self.assertEqual(self.client.get(f"{B}/admin/voters/{self.admin.id}").status_code, 404)

    def test_unknown_route_is_json_404(self):
        r = self.client.get(f"{B}/nope")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.json()["error"]["code"], "NOT_FOUND")


class ElectionSetupTests(Base):
    def test_create_election_with_positions_and_eligible_voters(self):
        self.as_user(self.admin)
        now = timezone.now()
        response = self.client.post(f"{B}/elections", {
            "title": "Student election",
            "startAt": (now - timedelta(hours=1)).isoformat(),
            "endAt": (now + timedelta(hours=1)).isoformat(),
            "positions": ["President", "Treasurer"],
            "eligibleVoterIds": [str(self.v1.id), str(self.v2.id)],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.content)
        election_id = response.json()["data"]["id"]
        self.assertEqual(
            [p["name"] for p in response.json()["data"]["positions"]],
            ["President", "Treasurer"],
        )
        self.assertEqual(
            VoterEligibility.objects.filter(election_id=election_id).count(), 2
        )

    def test_create_election_can_include_all_active_voters(self):
        self.v2.is_active = False
        self.v2.save(update_fields=["is_active"])
        self.as_user(self.admin)
        now = timezone.now()
        response = self.client.post(f"{B}/elections", {
            "title": "Open registration election",
            "startAt": (now - timedelta(hours=1)).isoformat(),
            "endAt": (now + timedelta(hours=1)).isoformat(),
            "allActiveVoters": True,
        }, format="json")
        self.assertEqual(response.status_code, 201, response.content)
        election_id = response.json()["data"]["id"]
        self.assertEqual(
            set(VoterEligibility.objects.filter(election_id=election_id).values_list("voter_id", flat=True)),
            {self.v1.id, self.v3.id},
        )

    def test_create_and_invalid_dates(self):
        self.as_user(self.admin)
        ok = self.client.post(f"{B}/elections", {
            "title": "E", "startAt": "2030-01-01T09:00:00Z", "endAt": "2030-01-01T16:00:00Z"}, format="json")
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(ok.json()["data"]["status"], "DRAFT")
        bad = self.client.post(f"{B}/elections", {
            "title": "E", "startAt": "2030-01-01T16:00:00Z", "endAt": "2030-01-01T16:00:00Z"}, format="json")
        self.assertEqual((bad.status_code, bad.json()["error"]["code"]), (400, "INVALID_DATE_RANGE"))
        self.assertEqual(Election.objects.count(), 1)

    def test_cannot_open_without_positions_or_candidates(self):
        eid, layout = self.build_election(status_open=False, positions=0)
        r = self.client.post(f"{B}/elections/{eid}/open")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "ELECTION_NOT_READY"))
        pid = self.client.post(f"{B}/elections/{eid}/positions", {"name": "P"}, format="json").json()["data"]["id"]
        self.client.post(f"{B}/positions/{pid}/candidates", {"name": "only one"}, format="json")
        self.assertEqual(self.client.post(f"{B}/elections/{eid}/open").status_code, 409)
        self.assertEqual(Election.objects.get(pk=eid).status, "DRAFT")

    def test_lock_after_active(self):
        eid, layout = self.build_election()
        pid = next(iter(layout))
        cid = layout[pid][0]
        checks = [
            self.client.put(f"{B}/elections/{eid}", {"title": "x", "startAt": "2030-01-01T00:00:00Z", "endAt": "2030-01-02T00:00:00Z"}, format="json"),
            self.client.post(f"{B}/elections/{eid}/positions", {"name": "new"}, format="json"),
            self.client.put(f"{B}/positions/{pid}", {"name": "z"}, format="json"),
            self.client.delete(f"{B}/positions/{pid}"),
            self.client.post(f"{B}/positions/{pid}/candidates", {"name": "late"}, format="json"),
            self.client.put(f"{B}/candidates/{cid}", {"name": "z"}, format="json"),
            self.client.delete(f"{B}/candidates/{cid}"),
            self.client.delete(f"{B}/elections/{eid}"),
        ]
        for r in checks:
            self.assertEqual(r.status_code, 409, r.content)
            self.assertIn(r.json()["error"]["code"], ("ELECTION_LOCKED",))

    def test_delete_draft_election(self):
        eid, _ = self.build_election(status_open=False)
        self.assertEqual(self.client.delete(f"{B}/elections/{eid}").status_code, 204)
        self.assertEqual(Election.objects.count(), 0)

    def test_eligibility_grant_list_revoke(self):
        eid, _ = self.build_election(status_open=False, grant=[self.v1, self.v2])
        r = self.client.post(f"{B}/elections/{eid}/eligibility", {"voterId": str(self.v1.id)}, format="json")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "ALREADY_ELIGIBLE"))
        r = self.client.post(f"{B}/elections/{eid}/eligibility", {"voterId": str(self.admin.id)}, format="json")
        self.assertEqual(r.status_code, 404)
        data = self.client.get(f"{B}/elections/{eid}/eligibility").json()["data"]
        self.assertEqual((data["eligibleCount"], data["votedCount"]), (2, 0))
        self.assertEqual(self.client.delete(f"{B}/elections/{eid}/eligibility/{self.v2.id}").status_code, 204)

    def test_schedule_then_open(self):
        eid, _ = self.build_election(status_open=False)
        r = self.client.post(f"{B}/elections/{eid}/schedule")
        self.assertEqual(r.json()["data"]["status"], "SCHEDULED")
        self.assertEqual(self.client.post(f"{B}/elections/{eid}/open").json()["data"]["status"], "ACTIVE")


class VotingTests(Base):
    def vote(self, eid, layout, user, pick=0):
        self.as_user(user)
        return self.client.post(f"{B}/elections/{eid}/ballots", self.ballot(layout, pick), format="json")

    def test_successful_ballot_and_privacy_schema(self):
        eid, layout = self.build_election(grant=[self.v1])
        r = self.vote(eid, layout, self.v1)
        self.assertEqual(r.status_code, 201, r.content)
        self.assertTrue(r.json()["data"]["receiptId"].startswith("rcpt_"))
        self.assertEqual(Participation.objects.count(), 1)
        self.assertEqual(Ballot.objects.count(), 1)
        self.assertEqual(BallotSelection.objects.count(), len(layout))
        # No path from a ballot to a voter: neither model has a voter/participation relation.
        for model in (Ballot, BallotSelection):
            names = {f.name for f in model._meta.get_fields()}
            self.assertFalse(names & {"voter", "voter_id", "participation", "user"})

    def test_duplicate_ballot(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.assertEqual(self.vote(eid, layout, self.v1).status_code, 201)
        r = self.vote(eid, layout, self.v1, pick=1)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "ALREADY_VOTED"))
        self.assertEqual(Ballot.objects.count(), 1)

    def test_db_constraint_blocks_duplicate_participation(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.vote(eid, layout, self.v1)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Participation.objects.create(election_id=eid, voter=self.v1, submitted_at=timezone.now())

    def test_ineligible_voter(self):
        eid, layout = self.build_election(grant=[self.v1])
        r = self.vote(eid, layout, self.v3)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (403, "NOT_ELIGIBLE"))
        self.assertEqual(self.client.get(f"{B}/voter/elections/{eid}/ballot").status_code, 403)
        self.assertEqual(Ballot.objects.count(), 0)

    def test_incomplete_ballot_leaves_nothing(self):
        eid, layout = self.build_election(grant=[self.v1])
        body = self.ballot(layout)
        body["selections"].pop()
        self.as_user(self.v1)
        r = self.client.post(f"{B}/elections/{eid}/ballots", body, format="json")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (422, "INCOMPLETE_BALLOT"))
        self.assertEqual((Participation.objects.count(), Ballot.objects.count(), BallotSelection.objects.count()), (0, 0, 0))

    def test_duplicate_position_selection(self):
        eid, layout = self.build_election(grant=[self.v1])
        pid = next(iter(layout))
        body = self.ballot(layout)
        body["selections"].append({"positionId": pid, "candidateId": layout[pid][1]})
        self.as_user(self.v1)
        r = self.client.post(f"{B}/elections/{eid}/ballots", body, format="json")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (422, "DUPLICATE_POSITION_SELECTION"))

    def test_candidate_from_other_position(self):
        eid, layout = self.build_election(grant=[self.v1])
        (p1, c1), (p2, c2) = list(layout.items())
        body = {"selections": [{"positionId": p1, "candidateId": c2[0]}, {"positionId": p2, "candidateId": c2[1]}]}
        self.as_user(self.v1)
        r = self.client.post(f"{B}/elections/{eid}/ballots", body, format="json")
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (422, "INVALID_CANDIDATE_FOR_POSITION"))
        self.assertEqual((Participation.objects.count(), Ballot.objects.count()), (0, 0))

    def test_candidate_from_another_election_rejected(self):
        eid, layout = self.build_election(grant=[self.v1])
        _, other = self.build_election(grant=[self.v1])
        self.as_user(self.v1)
        body = {"selections": [{"positionId": p, "candidateId": other_c[0]} for p, other_c in zip(layout, other.values())]}
        r = self.client.post(f"{B}/elections/{eid}/ballots", body, format="json")
        self.assertEqual(r.status_code, 422)

    def test_voter_id_in_body_is_ignored(self):
        eid, layout = self.build_election(grant=[self.v1])
        body = self.ballot(layout)
        body["voterId"] = str(self.v2.id)
        self.as_user(self.v1)
        self.assertEqual(self.client.post(f"{B}/elections/{eid}/ballots", body, format="json").status_code, 201)
        self.assertTrue(Participation.objects.filter(voter=self.v1).exists())
        self.assertFalse(Participation.objects.filter(voter=self.v2).exists())

    def test_closed_election_rejects_votes(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.client.post(f"{B}/elections/{eid}/close")
        r = self.vote(eid, layout, self.v1)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "ELECTION_NOT_ACTIVE"))
        self.assertEqual(Ballot.objects.count(), 0)

    def test_outside_time_window_rejected(self):
        eid, layout = self.build_election(grant=[self.v1])
        Election.objects.filter(pk=eid).update(start_at=timezone.now() + timedelta(hours=1), end_at=timezone.now() + timedelta(hours=2))
        r = self.vote(eid, layout, self.v1)
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "ELECTION_NOT_ACTIVE"))

    def test_voter_lists_status_and_ballot(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.as_user(self.v1)
        lst = self.client.get(f"{B}/voter/elections").json()["data"]
        self.assertEqual((len(lst), lst[0]["hasVoted"], lst[0]["canVote"]), (1, False, True))
        b = self.client.get(f"{B}/voter/elections/{eid}/ballot").json()["data"]
        self.assertEqual(len(b["positions"]), 2)
        self.assertEqual(self.client.get(f"{B}/voter/elections/{eid}/status").json()["data"], {"hasVoted": False})
        self.client.post(f"{B}/elections/{eid}/ballots", self.ballot(layout), format="json")
        st = self.client.get(f"{B}/voter/elections/{eid}/status").json()["data"]
        self.assertTrue(st["hasVoted"] and "submittedAt" in st)
        self.assertNotIn("selections", str(st))
        self.assertEqual(self.client.get(f"{B}/voter/elections/{eid}/ballot").status_code, 409)

    def test_other_voter_cannot_see_election(self):
        eid, _ = self.build_election(grant=[self.v1])
        self.as_user(self.v3)
        self.assertEqual(self.client.get(f"{B}/voter/elections").json()["data"], [])

    def test_revoke_blocked_once_active_or_voted(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.vote(eid, layout, self.v1)
        self.as_user(self.admin)
        self.assertEqual(self.client.delete(f"{B}/elections/{eid}/eligibility/{self.v1.id}").status_code, 409)


class ResultsTests(Base):
    def test_results_hidden_until_completed(self):
        eid, layout = self.build_election(grant=[self.v1])
        r = self.client.get(f"{B}/elections/{eid}/results")  # admin, ACTIVE
        self.assertEqual((r.status_code, r.json()["error"]["code"]), (409, "RESULTS_NOT_AVAILABLE"))
        self.as_user(self.v1)
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 409)

    def test_results_correct_after_close(self):
        eid, layout = self.build_election(grant=[self.v1, self.v2, self.v3])
        (p1, c1), (p2, c2) = list(layout.items())
        votes = [
            (self.v1, {p1: c1[0], p2: c2[0]}),
            (self.v2, {p1: c1[0], p2: c2[1]}),
            (self.v3, {p1: c1[1], p2: c2[1]}),
        ]
        for v, picks in votes:
            self.as_user(v)
            body = {"selections": [{"positionId": p, "candidateId": c} for p, c in picks.items()]}
            self.assertEqual(self.client.post(f"{B}/elections/{eid}/ballots", body, format="json").status_code, 201)
        self.as_user(self.admin)
        stats = self.client.get(f"{B}/elections/{eid}/stats").json()["data"]
        self.assertEqual((stats["eligibleVoters"], stats["submittedBallots"], stats["turnoutPercent"]), (3, 3, 100.0))
        self.assertEqual(self.client.post(f"{B}/elections/{eid}/close").json()["data"]["status"], "COMPLETED")
        res = self.client.get(f"{B}/elections/{eid}/results").json()["data"]
        self.assertEqual(res["totalBallots"], 3)
        by_pos = {p["positionId"]: {c["candidateId"]: c for c in p["candidates"]} for p in res["positions"]}
        self.assertEqual(by_pos[p1][c1[0]]["votes"], 2)
        self.assertEqual(by_pos[p1][c1[0]]["percentage"], 66.67)
        self.assertEqual(by_pos[p1][c1[1]]["votes"], 1)
        self.assertEqual(by_pos[p2][c2[1]]["votes"], 2)
        self.assertEqual(by_pos[p2][c2[0]]["votes"], 1)
        self.assertNotIn("voter", str(res).lower().replace("eligiblevoters", ""))
        # eligible voter can see them once released
        self.as_user(self.v1)
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 200)
        # ineligible voter cannot
        outsider = self.make_voter("v4")
        self.as_user(outsider)
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 403)

    def test_unreleased_results_hidden_from_voters_only(self):
        eid, layout = self.build_election(grant=[self.v1])
        self.client.post(f"{B}/elections/{eid}/close", {"releaseResults": False}, format="json")
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 200)  # admin
        self.as_user(self.v1)
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 409)
        self.as_user(self.admin)
        self.client.post(f"{B}/elections/{eid}/release-results")
        self.as_user(self.v1)
        self.assertEqual(self.client.get(f"{B}/elections/{eid}/results").status_code, 200)

    def test_dashboard(self):
        self.build_election(grant=[self.v1])
        d = self.client.get(f"{B}/admin/dashboard").json()["data"]
        self.assertEqual(d["totalVoters"], 3)
        self.assertEqual(d["electionsByStatus"]["ACTIVE"], 1)
        self.assertEqual(len(d["activeElections"]), 1)
