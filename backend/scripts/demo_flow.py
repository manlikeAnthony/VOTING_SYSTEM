#!/usr/bin/env python3
"""Runs the full SRS demo (section 14.1) against a running EVS backend.

Usage:
    python scripts/demo_flow.py --email admin@example.edu --password YourAdminPassword
Optional: --base http://127.0.0.1:8000/api/v1   (or set EVS_BASE, EVS_ADMIN_EMAIL, EVS_ADMIN_PASSWORD)
Needs only Python 3, no extra packages. Each run creates a NEW election and new voters.
"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone


def call(base, method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(base + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, {"raw": raw.decode(errors="replace")[:200]}
    except urllib.error.URLError as e:
        sys.exit(f"\nCannot reach the server at {base}\n({e.reason})\nIs `python manage.py runserver` running?")


def step(title):
    print(f"\n== {title}")


def expect(status, want, body, what):
    ok = status == want
    mark = "OK  " if ok else "FAIL"
    detail = "" if ok else f"  -> got {status}: {json.dumps(body)[:300]}"
    print(f"  [{mark}] {what} (HTTP {status}){detail}")
    if not ok:
        sys.exit("\nStopped: fix the failure above and run again.")
    return body["data"] if body and "data" in body else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=os.environ.get("EVS_BASE", "http://127.0.0.1:8000/api/v1"))
    ap.add_argument("--email", default=os.environ.get("EVS_ADMIN_EMAIL"))
    ap.add_argument("--password", default=os.environ.get("EVS_ADMIN_PASSWORD"))
    a = ap.parse_args()
    if not a.email or not a.password:
        sys.exit("Provide --email and --password (the admin you created with seed_admin).")
    base = a.base.rstrip("/")
    tag = str(int(time.time()))
    voter_pw = "DemoVoter123"

    step("1. Admin logs in")
    s, b = call(base, "POST", "/auth/login", {"email": a.email, "password": a.password})
    admin = expect(s, 200, b, "admin login")["accessToken"]

    step("2. Admin creates an election with 2 positions x 2 candidates")
    now = datetime.now(timezone.utc)
    s, b = call(base, "POST", "/elections", {
        "title": f"Demo Election {tag}", "description": "Created by demo_flow.py",
        "startAt": (now - timedelta(hours=1)).isoformat(),
        "endAt": (now + timedelta(days=1)).isoformat(),
    }, admin)
    eid = expect(s, 201, b, "create election")["id"]
    layout = {}
    for pos, cands in (("President", ["Amy", "Bola"]), ("Secretary", ["John", "Chioma"])):
        s, b = call(base, "POST", f"/elections/{eid}/positions", {"name": pos}, admin)
        pid = expect(s, 201, b, f"add position {pos}")["id"]
        layout[pid] = []
        for c in cands:
            s, b = call(base, "POST", f"/positions/{pid}/candidates", {"name": c}, admin)
            layout[pid].append(expect(s, 201, b, f"add candidate {c}")["id"])

    step("3. Admin creates 3 voters and grants eligibility to 2")
    voters = []
    for i in (1, 2, 3):
        email = f"demo{tag}.v{i}@example.edu"
        s, b = call(base, "POST", "/admin/voters", {
            "name": f"Demo Voter {i}", "email": email,
            "matricNumber": f"DEMO/{tag}/{i}", "temporaryPassword": voter_pw}, admin)
        voters.append({"id": expect(s, 201, b, f"create voter {i}")["id"], "email": email})
    for v in voters[:2]:
        s, b = call(base, "POST", f"/elections/{eid}/eligibility", {"voterId": v["id"]}, admin)
        expect(s, 201, b, f"grant eligibility to {v['email']}")

    step("4. Admin opens the election")
    s, b = call(base, "POST", f"/elections/{eid}/open", None, admin)
    print(f"  status is now {expect(s, 200, b, 'open election')['status']}")

    def login_voter(v):
        s, b = call(base, "POST", "/auth/login", {"email": v["email"], "password": voter_pw})
        return expect(s, 200, b, f"login {v['email']}")["accessToken"]

    def ballot_for(tok, pick):
        s, b = call(base, "GET", f"/voter/elections/{eid}/ballot", None, tok)
        pos = expect(s, 200, b, "fetch ballot")["positions"]
        return {"selections": [{"positionId": p["id"], "candidateId": p["candidates"][pick]["id"]} for p in pos]}

    step("5. Voter 1 votes, then tries to vote twice")
    t1 = login_voter(voters[0])
    body = ballot_for(t1, 0)
    s, b = call(base, "POST", f"/elections/{eid}/ballots", body, t1)
    print(f"  receipt: {expect(s, 201, b, 'submit ballot')['receiptId']}")
    s, b = call(base, "POST", f"/elections/{eid}/ballots", body, t1)
    expect(s, 409, b, "second submission is rejected")
    print(f"  server said: {b['error']['code']}")

    step("6. Voter 2 votes differently; voter 3 (not eligible) is refused")
    t2 = login_voter(voters[1])
    s, b = call(base, "POST", f"/elections/{eid}/ballots", ballot_for(t2, 1), t2)
    expect(s, 201, b, "voter 2 submits")
    t3 = login_voter(voters[2])
    s, b = call(base, "POST", f"/elections/{eid}/ballots", body, t3)
    expect(s, 403, b, "ineligible voter rejected")

    step("7. Results are hidden while ACTIVE")
    s, b = call(base, "GET", f"/elections/{eid}/results", None, admin)
    expect(s, 409, b, "results blocked before closing")

    step("8. Admin closes the election and views results")
    s, b = call(base, "POST", f"/elections/{eid}/close", None, admin)
    expect(s, 200, b, "close election")
    s, b = call(base, "GET", f"/elections/{eid}/results", None, admin)
    res = expect(s, 200, b, "fetch results")
    print(f"\n  Ballots: {res['totalBallots']}   Eligible: {res['eligibleVoters']}   Turnout: {res['turnoutPercent']}%")
    for p in res["positions"]:
        print(f"\n  {p['name']}")
        for c in p["candidates"]:
            print(f"    {c['name']:<10} {c['votes']} vote(s)  {c['percentage']}%")
    print("\nDemo complete. Election id:", eid)


if __name__ == "__main__":
    main()
