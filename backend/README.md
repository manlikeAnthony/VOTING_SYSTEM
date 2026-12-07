# Electronic Voting System: Backend (Django REST Framework)

Implements the SRS "Electronic Voting System – SRS & Technical Implementation Guide" (REST API under `/api/v1`).
Stack: Django 5 + DRF, JWT (PyJWT), bcrypt, PostgreSQL (SQLite fallback for quick dev).

## Run it
```bash
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # then edit secrets / DATABASE_URL
python manage.py migrate
python manage.py seed_admin                             # uses ADMIN_* from .env
python manage.py seed_demo                              # optional: 3 voters + a DRAFT election
python manage.py runserver
python manage.py test api
```
PostgreSQL: create a database and set `DATABASE_URL=postgres://user:pass@localhost:5432/evs` in `.env`.
The checked-in `.env.example` selects PostgreSQL; for a quick local run without PostgreSQL,
remove `DATABASE_URL` to use the development-only SQLite fallback. Public student registration
creates voter-only accounts and is rate-limited; admin accounts must still be seeded or created by an admin.
Production: `DEBUG=false`, set PostgreSQL `DATABASE_URL`, `DJANGO_SECRET_KEY`, `JWT_SECRET`,
`ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, SMTP settings, and run `gunicorn evs.wsgi`.
Production startup rejects a missing or non-PostgreSQL `DATABASE_URL`.

## Layout
```
evs/                settings, urls, wsgi
api/models.py       users, elections, positions, candidates, eligibility, participation, ballots, selections
api/auth.py         JWT creation + requireAuth (re-checks the account is active on every request)
api/permissions.py  requireRole: IsAdmin / IsVoter
api/errors.py       { "error": { code, message, details } } envelope + central handler
api/services/       elections (state machine), voting (transactional submit), results
api/views/          auth, voters, elections, setup, voting, results, support
api/tests.py        SRS section 14 test plan
```

## Endpoints
Exactly as SRS section 8, plus three small additions marked (+).

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` (public student voter signup), `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `POST /auth/logout` |
| Voters (ADMIN) | `GET/POST /admin/voters`, `GET/PUT /admin/voters/:id`, `PATCH /admin/voters/:id/status` |
| Elections (ADMIN) | `GET/POST /elections`, `GET/PUT/DELETE /elections/:id`, `POST /elections/:id/open`, `POST /elections/:id/close`, (+) `POST /elections/:id/schedule`, (+) `POST /elections/:id/release-results`, `GET /elections/:id/stats`, `GET /admin/dashboard` |
| Setup (ADMIN) | `GET/POST /elections/:id/positions`, `PUT/DELETE /positions/:id`, `GET/POST /positions/:id/candidates`, `PUT/DELETE /candidates/:id` |
| Eligibility (ADMIN) | `POST/GET /elections/:id/eligibility`, `DELETE /elections/:id/eligibility/:voterId` |
| Voter | `GET /voter/elections`, `GET /voter/elections/:id/ballot`, `GET /voter/elections/:id/status`, `POST /elections/:id/ballots`, `POST /support/contact` |
| Results | `GET /elections/:id/results` (ADMIN once COMPLETED; eligible VOTER once COMPLETED **and** released) |

`POST /elections` can also create positions and grant eligibility in the same transaction:
send `positions` and either `allActiveVoters: true` or an explicit `eligibleVoterIds` list.

## Decisions where the SRS was silent or inconsistent (tell the frontend team)
1. **Duplicate voter error codes:** SRS 8.3 says `EMAIL_EXISTS` / `MATRIC_NUMBER_EXISTS`; 11.1 says `DUPLICATE_USER_IDENTIFIER`. The API returns the specific 8.3 codes (`DUPLICATE_USER_IDENTIFIER` only on a rare race).
2. **Releasing results:** closing sets `COMPLETED` and, by default, `resultsReleased=true`. Send `{"releaseResults": false}` to the close call to hold results back, then call (+) `release-results` later. Admins can always see results once COMPLETED.
3. **SCHEDULED:** the SRS has the state but no endpoint, so (+) `POST /elections/:id/schedule` was added. `open` works from DRAFT or SCHEDULED.
4. **Voting window:** `open` fails if `endAt` is already past. Ballots are accepted only when status is ACTIVE **and** `startAt <= now <= endAt`. For a live demo, set `startAt` in the past.
5. **`GET /voter/elections/:id/ballot`:** DRAFT -> 404, not eligible -> 403, COMPLETED -> 409 `ELECTION_NOT_ACTIVE`, already voted -> 409 `ALREADY_VOTED`; otherwise 200 with `canVote` (false while SCHEDULED or outside the window). Voters never see DRAFT elections.
6. **Eligibility:** can be granted until COMPLETED, but revoked only while DRAFT/SCHEDULED and before the voter has voted.
7. **IDs are UUIDs** (the `elc_123` / `usr_123` examples in the SRS are illustrative).

## Privacy / integrity notes
- `ballots` and `ballot_selections` have no voter or participation reference. UUID keys (not sequential) and an hour-coarsened ballot timestamp make it harder to line ballots up with participation rows by order or time. This is still **not** guaranteed anonymity (DB admins, backups, logs), as the SRS says.
- Submission is one transaction: election row lock -> participation insert (unique `(election, voter)`) -> ballot -> selections. Any failure rolls everything back; a unique-violation maps to `409 ALREADY_VOTED`.
- Request bodies and tokens are never logged.
- Public registration creates VOTER accounts only; nobody can self-assign ADMIN. Admin accounts must be created with `seed_admin`.

## Known limitations
- Concurrent double-submit relies on the Postgres unique constraint + row lock. Tests use the configured `DATABASE_URL` (SQLite when unset); a real two-request race should still be checked on PostgreSQL before the demo.
- Login rate limiting uses Django's per-process cache; with several gunicorn workers use a shared cache (Redis) for a strict limit.
- In development, password-reset links are printed by Django's console email backend. Bulk voter import and token revocation are not implemented. Password reset and support mail require SMTP settings in production.

## Automated demo (no clicking)
**Seed the CastIt role accounts** (run from `backend/` after migrations):
```bash
python manage.py seed_roles
```
This creates or refreshes `oreelijah33@gmail.com` as ADMIN and `onyejesichibuike@gmail.com` / `oloyeMaxwell@gmail.com` as VOTER accounts. All three use the requested development password `admincastit@1`. This seed is intended for local development only.

**Python script** (needs only Python 3; the server must be running):
```bash
python scripts/demo_flow.py --email admin@example.edu --password YourAdminPassword
```
It creates a fresh election, voters, votes, a rejected duplicate, closes, and prints results. Safe to rerun.

**Postman collection:** import `postman/EVS_Demo_Flow.postman_collection.json`, open the collection's **Variables** tab,
set `adminEmail` and `adminPassword` (Current value), save, then Runner -> Run collection. Tokens and IDs are saved automatically.
