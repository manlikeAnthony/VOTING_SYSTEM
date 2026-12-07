import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getSession } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import ElectionsTable from "../../components/Shared/ElectionsTable.jsx";
import Note from "../../components/Shared/Note.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

const formatDate = (value) => new Date(value).toLocaleString(undefined, {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [elections, setElections] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/admin/dashboard"), api("/elections")])
      .then(([stats, list]) => {
        setDashboard(stats);
        setElections(list.slice(0, 5).map((e) => ({
          id: e.id,
          name: e.title,
          status: e.status[0] + e.status.slice(1).toLowerCase(),
          turnout: e.eligibleCount
            ? `${Math.round((e.participationCount / e.eligibleCount) * 100)}%`
            : "—",
          ends: formatDate(e.endAt),
        })));
      })
      .catch((err) => setError(err.message));
  }, []);

  const stats = dashboard ? [
    { label: "Registered voters", value: dashboard.totalVoters },
    { label: "Votes cast", value: dashboard.participationCount },
    { label: "Active elections", value: dashboard.electionsByStatus.ACTIVE },
    { label: "Completed elections", value: dashboard.electionsByStatus.COMPLETED },
  ] : [];

  return (
    <>
      <PageHeader title="Dashboard">
        <Link to="/admin/elections/new" className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />
          Create election
        </Link>
      </PageHeader>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!dashboard && !error && <p className="ci-muted" role="status">Loading dashboard…</p>}
      {dashboard && (
        <>
          <div className="row row-cols-2 row-cols-lg-4 g-3 mb-4">
            {stats.map((stat) => (
              <div className="col" key={stat.label}>
                <div className="ci-card p-3 h-100">
                  <div className="ci-muted small">{stat.label}</div>
                  <div className="fs-2 fw-semibold">{stat.value}</div>
                </div>
              </div>
            ))}
          </div>

          <h2 className="h5 fw-semibold mb-2">Recent elections</h2>
          <div className="mb-4">
            {elections.length > 0
              ? <ElectionsTable rows={elections} />
              : <p className="ci-muted">No elections have been created yet.</p>}
          </div>

          <h2 className="h5 fw-semibold mb-2">Quick actions</h2>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/admin/candidates/new" className="btn btn-ci-outline">
              <i className="bi bi-person-plus me-2" />Add candidate
            </Link>
            <Link to="/admin/voters" className="btn btn-ci-outline">
              <i className="bi bi-person-vcard me-2" />Manage voters
            </Link>
            <Link to="/admin/results" className="btn btn-ci-outline">
              <i className="bi bi-bar-chart me-2" />View results
            </Link>
          </div>
        </>
      )}
    </>
  );
}

function VoterDashboard() {
  const [elections, setElections] = useState(null);
  const [error, setError] = useState("");
  const user = getSession()?.user;

  useEffect(() => {
    api("/voter/elections")
      .then(setElections)
      .catch((err) => setError(err.message));
  }, []);

  const active = (elections ?? []).filter((e) => e.canVote);
  const upcoming = (elections ?? []).filter((e) => e.status === "SCHEDULED");
  const voted = (elections ?? []).filter((e) => e.hasVoted).length;

  return (
    <>
      <div className="mb-3">
        <h1 className="h2 fw-semibold mb-0">Hello, {user?.name?.split(" ")[0] || "Student"}</h1>
        <p className="ci-muted mb-0">
          {active.length ? `You have ${active.length} election${active.length === 1 ? "" : "s"} open.` : "Your elections and voting activity."}
        </p>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {elections === null && !error && <p className="ci-muted" role="status">Loading your elections…</p>}
      {elections && (
        <>
          <div className="row row-cols-1 row-cols-sm-3 g-3 my-1">
            {[["Open", active.length], ["Upcoming", upcoming.length], ["Votes recorded", voted]].map(([label, count]) => (
              <div className="col" key={label}>
                <div className="ci-card p-3 h-100">
                  <div className="ci-leaf">{label}</div>
                  <div className="fs-2 fw-bold ci-leaf">{count}</div>
                </div>
              </div>
            ))}
          </div>

          <h2 className="h5 ci-leaf fw-semibold mt-4 mb-2">Your elections</h2>
          {elections.length === 0 && <p className="ci-muted">No elections are currently assigned to your account.</p>}
          <div className="d-flex flex-column gap-3">
            {elections.map((election) => (
              <div className="ci-card p-3 p-md-4" key={election.id}>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                  <div>
                    <StatusBadge status={election.hasVoted ? "Voted" : election.status} />
                    <h3 className="h5 fw-semibold mt-2 mb-1">{election.title}</h3>
                    <p className="ci-muted mb-0">Closes {formatDate(election.endAt)}</p>
                  </div>
                  {election.canVote ? (
                    <Link to={`/voter/elections/${election.id}`} className="btn btn-ci">Vote now</Link>
                  ) : (
                    <span className="ci-muted">{election.resultsAvailable ? "Results available" : election.hasVoted ? "Vote recorded" : "Not open yet"}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Note className="mt-4">Your vote is private. Nobody can see who you chose.</Note>
        </>
      )}
    </>
  );
}

export default function Overview({ role = "admin" }) {
  return role === "admin" ? <AdminDashboard /> : <VoterDashboard />;
}
