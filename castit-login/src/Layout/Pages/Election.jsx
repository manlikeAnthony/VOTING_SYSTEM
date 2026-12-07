import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import ElectionsTable from "../../components/Shared/ElectionsTable.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

const formatDate = (value) => new Date(value).toLocaleString(undefined, {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

const toTableRow = (election) => ({
  id: election.id,
  name: election.title,
  status: election.status[0] + election.status.slice(1).toLowerCase(),
  turnout: election.eligibleCount
    ? `${Math.round((election.participationCount / election.eligibleCount) * 100)}%`
    : "—",
  ends: formatDate(election.endAt),
});

function VoterElections() {
  const [elections, setElections] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/voter/elections")
      .then(setElections)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <PageHeader title="Elections" subtitle="Vote in open elections and see what's coming up." />
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {elections === null && !error && <p className="ci-muted" role="status">Loading elections…</p>}
      {elections?.length === 0 && <p className="ci-muted">No elections are currently available to you.</p>}
      <div className="d-flex flex-column gap-3">
        {(elections ?? []).map((election) => (
          <div className="ci-card p-3 p-md-4" key={election.id}>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
              <div>
                <StatusBadge status={election.hasVoted ? "Voted" : election.status} />
                <h2 className="h4 fw-semibold mt-2 mb-1">{election.title}</h2>
                <p className="ci-muted mb-0">Closes {formatDate(election.endAt)}</p>
              </div>
              {election.canVote ? (
                <Link to={`/voter/elections/${election.id}`} className="btn btn-ci">View election</Link>
              ) : (
                <span className="ci-muted">{election.resultsAvailable ? "Results available" : election.hasVoted ? "Your vote is recorded" : "Not open for voting"}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Election({ role = "admin" }) {
  const [elections, setElections] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const data = await api("/elections");
      setElections(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (role === "voter") return;
    load();
  }, [role, load]);

  const transition = async (election) => {
    const closing = election.status === "ACTIVE";
    if (closing && !window.confirm(`Close "${election.title}"? Voting will stop and results will be released.`)) return;
    setBusyId(election.id);
    setError("");
    try {
      await api(`/elections/${election.id}/${closing ? "close" : "open"}`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  };

  if (role === "voter") return <VoterElections />;
  const rows = elections?.map((election) => ({
    ...toTableRow(election),
    action: election.status === "COMPLETED"
      ? <Link to={`/admin/results/${election.id}`} className="ci-link">View results</Link>
      : <button
          type="button"
          className="btn btn-sm btn-ci-outline"
          disabled={busyId === election.id}
          onClick={() => transition(election)}
        >
          {busyId === election.id ? "Updating…" : election.status === "ACTIVE" ? "Close election" : "Open election"}
        </button>,
  }));

  return <>
    <PageHeader title="Elections">
      <Link to="/admin/elections/new" className="btn btn-ci btn-lg">
        <i className="bi bi-plus-lg me-2" />
        Create election
      </Link>
    </PageHeader>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {elections === null && !error && <p className="ci-muted" role="status">Loading elections…</p>}
    {rows && <ElectionsTable rows={rows} />}
  </>;
}
