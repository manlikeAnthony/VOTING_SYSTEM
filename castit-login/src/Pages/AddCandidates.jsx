import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";

export default function AddCandidates() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [elections, setElections] = useState([]);
  const [electionId, setElectionId] = useState(searchParams.get("electionId") || "");
  const [positions, setPositions] = useState([]);
  const [positionId, setPositionId] = useState(searchParams.get("positionId") || "");
  const [name, setName] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/elections")
      .then((items) => {
        setElections(items);
        if (!items.some((item) => item.id === electionId)) setElectionId(items[0]?.id ?? "");
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!electionId) {
      setPositions([]);
      setPositionId("");
      return;
    }
    api(`/elections/${electionId}`)
      .then((election) => {
        setPositions(election.positions);
        setPositionId((current) => election.positions.some((p) => p.id === current)
          ? current
          : election.positions[0]?.id ?? "");
      })
      .catch((err) => setError(err.message));
  }, [electionId]);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/positions/${positionId}/candidates`, {
        method: "POST",
        body: { name, bio: manifesto },
      });
      navigate("/admin/candidates");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <BackLink>Back to candidates</BackLink>
      <h1 className="h2 fw-semibold mb-3">Add candidate</h1>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!elections.length && !error && <p className="ci-muted">Create an election before adding candidates.</p>}

      <form onSubmit={save}>
        <div className="ci-card p-3 p-md-4 mb-3">
          <div className="mb-3">
            <label htmlFor="name" className="form-label">Full name</label>
            <input id="name" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label htmlFor="election" className="form-label">Election</label>
              <select id="election" className="form-select" value={electionId} onChange={(e) => setElectionId(e.target.value)} required>
                {elections.map((election) => <option key={election.id} value={election.id}>{election.title}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="position" className="form-label">Position</label>
              <select id="position" className="form-select" value={positionId} onChange={(e) => setPositionId(e.target.value)} required>
                {positions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="manifesto" className="form-label">Short manifesto</label>
            <textarea
              id="manifesto"
              rows={4}
              className="form-control"
              value={manifesto}
              onChange={(e) => setManifesto(e.target.value)}
            />
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => navigate(-1)}>Cancel</button>
          <button type="submit" className="btn btn-ci btn-lg" disabled={busy || !positionId}>
            {busy ? "Saving…" : "Save candidate"}
          </button>
        </div>
      </form>
    </>
  );
}
