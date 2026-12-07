import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";

const avatarColors = ["#b9c48f", "#e6dcc8", "#e4c4b4"];
const initials = (name) => name.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();

export default function Candidates() {
  const [elections, setElections] = useState([]);
  const [electionId, setElectionId] = useState("");
  const [election, setElection] = useState(null);
  const [positionId, setPositionId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/elections")
      .then((items) => {
        setElections(items);
        if (items.length) setElectionId(items[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!electionId) {
      setElection(null);
      return;
    }
    api(`/elections/${electionId}`)
      .then((item) => {
        setElection(item);
        setPositionId((current) => item.positions.some((p) => p.id === current) ? current : item.positions[0]?.id ?? "");
      })
      .catch((err) => setError(err.message));
  }, [electionId]);

  const positions = election?.positions ?? [];
  const selectedPosition = positions.find((position) => position.id === positionId);
  const remove = async (candidateId) => {
    if (!window.confirm("Remove this candidate?")) return;
    try {
      await api(`/candidates/${candidateId}`, { method: "DELETE" });
      const updated = await api(`/elections/${electionId}`);
      setElection(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Candidates">
        <Link to={`/admin/candidates/new?electionId=${electionId}&positionId=${positionId}`} className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />Add candidate
        </Link>
      </PageHeader>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <select
          className="form-select w-auto"
          value={electionId}
          onChange={(event) => setElectionId(event.target.value)}
          aria-label="Election"
        >
          {elections.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <div className="d-flex flex-wrap gap-2">
          {positions.map((position) => (
            <button
              key={position.id}
              type="button"
              className={`btn ci-chip ${position.id === positionId ? "active" : ""}`}
              onClick={() => setPositionId(position.id)}
            >
              {position.name}
            </button>
          ))}
        </div>
      </div>
      {!elections.length && !error && <p className="ci-muted">Create an election before adding candidates.</p>}
      {!election && elections.length > 0 && !error && <p className="ci-muted" role="status">Loading candidates…</p>}
      {election && !positions.length && <p className="ci-muted">This election has no positions yet.</p>}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
        {(selectedPosition?.candidates ?? []).map((candidate, i) => (
          <div className="col" key={candidate.id}>
            <div className="ci-card text-center p-3 h-100">
              <div
                className="ci-avatar rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2"
                style={{ background: avatarColors[i % avatarColors.length] }}
              >
                {initials(candidate.name)}
              </div>
              <div className="fw-semibold">{candidate.name}</div>
              <div className="ci-muted mb-2">{selectedPosition.name}</div>
              {candidate.bio && <p className="small">{candidate.bio}</p>}
              <button type="button" className="btn btn-link ci-back" onClick={() => remove(candidate.id)}>Remove</button>
            </div>
          </div>
        ))}
        {election && positions.length > 0 && (
          <div className="col">
            <Link
              to={`/admin/candidates/new?electionId=${electionId}&positionId=${positionId}`}
              className="ci-dashed d-flex flex-column align-items-center justify-content-center text-decoration-none h-100 p-3"
              style={{ minHeight: 190 }}
            >
              <i className="bi bi-plus-lg fs-3" />
              <span className="fw-medium">Add candidate</span>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
