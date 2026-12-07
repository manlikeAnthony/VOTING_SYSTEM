import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import Note from "../components/Shared/Note.jsx";

const formatDate = (value) => new Date(value).toLocaleString(undefined, {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
});

export default function ElectionOpened() {
  const { id } = useParams();
  const [election, setElection] = useState(null);
  const [positions, setPositions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const elections = await api("/voter/elections");
        const current = elections.find((item) => item.id === id);
        if (!current) throw new Error("Election not found or you are not eligible to view it.");
        const ballot = !current.hasVoted && current.status !== "COMPLETED"
          ? await api(`/voter/elections/${id}/ballot`)
          : null;
        if (active) {
          setElection(current);
          setPositions(ballot?.positions ?? []);
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    };
    load();
    return () => { active = false; };
  }, [id]);

  if (error) return <div className="alert alert-danger" role="alert">{error}</div>;
  if (!election) return <p className="ci-muted" role="status">Loading election…</p>;

  return (
    <>
      <BackLink>Back to elections</BackLink>

      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
        <div>
          <StatusBadge status={election.hasVoted ? "Voted" : election.status} />
          <h1 className="h2 fw-semibold mt-2 mb-1">{election.title}</h1>
          <div className="ci-leaf">
            Starts {formatDate(election.startAt)} <span className="mx-1">•</span>
            Closes {formatDate(election.endAt)}
          </div>
        </div>
        {election.canVote && (
          <Link to="vote" className="btn btn-ci btn-lg px-4">Start voting</Link>
        )}
      </div>

      <div className="ci-card p-3 p-md-4 mb-4">
        <h2 className="h6 fw-semibold mb-1">About this election</h2>
        <p className="ci-muted mb-0">{election.description || "No additional details have been provided."}</p>
      </div>

      {positions.length > 0 && (
        <div className="ci-card p-3 mb-4">
          <h2 className="h6 ci-leaf fw-semibold mb-2">Positions</h2>
          <div className="ci-rows">
            {positions.map((position) => (
              <div key={position.id} className="d-flex justify-content-between py-3 ci-leaf">
                <span>{position.name}</span>
                <span className="fw-semibold">{position.candidates.length} Candidates</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {election.hasVoted && <div className="alert alert-success" role="status">Your vote has been recorded.</div>}
      {!election.canVote && !election.hasVoted && (
        <div className="alert alert-info" role="status">Voting is not currently open for this election.</div>
      )}
      <Note icon="bi-info-circle">You can’t change your vote after you submit it.</Note>
    </>
  );
}
