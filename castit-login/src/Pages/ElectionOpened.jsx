import { Link } from "react-router-dom";
import { votingElection } from "../data/mockData.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import Note from "../components/Shared/Note.jsx";

export default function ElectionOpened() {
  const e = votingElection;

  return (
    <>
      <BackLink>Back to elections</BackLink>

      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
        <div>
          <StatusBadge status="open">Open</StatusBadge>
          <h1 className="h2 fw-semibold mt-2 mb-1">{e.title}</h1>
          <div className="ci-leaf">
            {e.opens} <span className="mx-1">•</span> {e.closes}
          </div>
        </div>
        <Link to="vote" className="btn btn-ci btn-lg px-4">Start voting</Link>
      </div>

      <div className="ci-card p-3 p-md-4 mb-4">
        <h2 className="h6 fw-semibold mb-1">About this election</h2>
        <p className="ci-muted mb-0">{e.about}</p>
      </div>

      <div className="ci-card p-3 mb-4">
        <h2 className="h6 ci-leaf fw-semibold mb-2">Positions</h2>
        <div className="ci-rows">
          {e.positions.map((p) => (
            <div key={p.name} className="d-flex justify-content-between py-3 ci-leaf">
              <span>{p.name}</span>
              <span className="fw-semibold">{p.candidates.length} Candidates</span>
            </div>
          ))}
        </div>
      </div>

      <Note icon="bi-info-circle">You can’t change your vote after you submit it.</Note>
    </>
  );
}
