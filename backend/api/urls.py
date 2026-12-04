from django.urls import path

from .views import auth, elections, results, setup, voters, voting

urlpatterns = [
    # auth
    path("auth/login", auth.LoginView.as_view()),
    path("auth/me", auth.MeView.as_view()),
    path("auth/logout", auth.LogoutView.as_view()),
    # voter management (admin)
    path("admin/voters", voters.VoterListCreateView.as_view()),
    path("admin/voters/<uuid:voter_id>", voters.VoterDetailView.as_view()),
    path("admin/voters/<uuid:voter_id>/status", voters.VoterStatusView.as_view()),
    path("admin/dashboard", elections.AdminDashboardView.as_view()),
    # elections
    path("elections", elections.ElectionListCreateView.as_view()),
    path("elections/<uuid:election_id>", elections.ElectionDetailView.as_view()),
    path("elections/<uuid:election_id>/schedule", elections.ElectionScheduleView.as_view()),
    path("elections/<uuid:election_id>/open", elections.ElectionOpenView.as_view()),
    path("elections/<uuid:election_id>/close", elections.ElectionCloseView.as_view()),
    path("elections/<uuid:election_id>/release-results", elections.ElectionReleaseResultsView.as_view()),
    path("elections/<uuid:election_id>/stats", elections.ElectionStatsView.as_view()),
    path("elections/<uuid:election_id>/results", results.ElectionResultsView.as_view()),
    # positions / candidates
    path("elections/<uuid:election_id>/positions", setup.PositionListCreateView.as_view()),
    path("positions/<uuid:position_id>", setup.PositionDetailView.as_view()),
    path("positions/<uuid:position_id>/candidates", setup.CandidateListCreateView.as_view()),
    path("candidates/<uuid:candidate_id>", setup.CandidateDetailView.as_view()),
    # eligibility
    path("elections/<uuid:election_id>/eligibility", setup.EligibilityListCreateView.as_view()),
    path("elections/<uuid:election_id>/eligibility/<uuid:voter_id>", setup.EligibilityDetailView.as_view()),
    # voting
    path("elections/<uuid:election_id>/ballots", voting.SubmitBallotView.as_view()),
    path("voter/elections", voting.VoterElectionListView.as_view()),
    path("voter/elections/<uuid:election_id>/ballot", voting.VoterBallotView.as_view()),
    path("voter/elections/<uuid:election_id>/status", voting.VoterStatusView.as_view()),
]
