import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";

const toLocalInput = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

export default function CreateElection() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState(() => toLocalInput(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  const [end, setEnd] = useState(() => toLocalInput(new Date(Date.now() + 48 * 60 * 60 * 1000)));
  const [positions, setPositions] = useState(["President", "General secretary", "Treasurer"]);
  const [adding, setAdding] = useState(false);
  const [newPosition, setNewPosition] = useState("");
  const [voters, setVoters] = useState(null);
  const [voterError, setVoterError] = useState("");
  const [eligibleMode, setEligibleMode] = useState("all");
  const [selectedVoterIds, setSelectedVoterIds] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/admin/voters")
      .then(setVoters)
      .catch((err) => setVoterError(err.message));
  }, []);

  const addPosition = () => {
    const name = newPosition.trim();
    if (name && !positions.includes(name)) setPositions([...positions, name]);
    setNewPosition("");
    setAdding(false);
  };

  const activeVoters = (voters ?? []).filter((voter) => voter.isActive);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/elections", {
        method: "POST",
        body: {
          title,
          description,
          startAt: new Date(start).toISOString(),
          endAt: new Date(end).toISOString(),
          positions,
          allActiveVoters: eligibleMode === "all",
          eligibleVoterIds: eligibleMode === "selected" ? selectedVoterIds : [],
        },
      });
      navigate("..", { relative: "path" });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <BackLink>Back to elections</BackLink>
      <h1 className="h2 fw-semibold mb-3">Create election</h1>

      <form onSubmit={submit}>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {voterError && <div className="alert alert-danger" role="alert">Could not load voters: {voterError}</div>}
        <div className="ci-card p-3 p-md-4 mb-3">
          <div className="mb-3">
            <label htmlFor="title" className="form-label">Election title</label>
            <input
              id="title"
              className="form-control"
              placeholder="Student union general election 2026"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label htmlFor="description" className="form-label">Description</label>
            <textarea
              id="description"
              rows={3}
              className="form-control"
              placeholder="Choose your representatives for the 2026/27 session."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label htmlFor="start" className="form-label">Start date and time</label>
              <input id="start" type="datetime-local" className="form-control" value={start} onChange={(e) => setStart(e.target.value)} required />
            </div>
            <div className="col-md-6">
              <label htmlFor="end" className="form-label">End date and time</label>
              <input id="end" type="datetime-local" className="form-control" value={end} onChange={(e) => setEnd(e.target.value)} required />
            </div>
          </div>

          <div className="mb-3">
            <div className="form-label">Positions</div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              {positions.map((p) => (
                <span key={p} className="ci-tag d-inline-flex align-items-center gap-2 rounded-3 px-3 py-2">
                  {p}
                  <button
                    type="button"
                    className="btn btn-sm p-0 border-0"
                    aria-label={`Remove ${p}`}
                    onClick={() => setPositions(positions.filter((x) => x !== p))}
                  >
                    <i className="bi bi-x-lg" />
                  </button>
                </span>
              ))}

              {adding ? (
                <input
                  autoFocus
                  className="form-control w-auto"
                  placeholder="Position name"
                  value={newPosition}
                  onChange={(e) => setNewPosition(e.target.value)}
                  onBlur={addPosition}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addPosition();
                    }
                  }}
                />
              ) : (
                <button type="button" className="btn ci-dashed px-3 py-2" onClick={() => setAdding(true)}>
                  <i className="bi bi-plus-lg me-2" />
                  Add position
                </button>
              )}
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="who" className="form-label">Eligible students</label>
            <select id="who" className="form-select" value={eligibleMode} onChange={(e) => setEligibleMode(e.target.value)} disabled={voters === null || !!voterError}>
              <option value="all">All active registered students</option>
              <option value="selected">Choose students</option>
            </select>
            {eligibleMode === "selected" && (
              <>
                <select
                  className="form-select mt-2"
                  multiple
                  value={selectedVoterIds}
                  onChange={(e) => setSelectedVoterIds(Array.from(e.target.selectedOptions, (option) => option.value))}
                  aria-label="Select eligible students"
                  disabled={voters === null || !!voterError}
                >
                  {activeVoters.map((voter) => (
                    <option key={voter.id} value={voter.id}>{voter.name} — {voter.matricNumber}</option>
                  ))}
                </select>
                <div className="form-text">The student picker lists up to 500 accounts. Choose “All active registered students” to include every active voter.</div>
              </>
            )}
            {voters === null && !voterError && <div className="form-text">Loading registered students…</div>}
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="submit" className="btn btn-ci btn-lg" disabled={busy || voters === null || !!voterError || positions.length === 0}>
            {busy ? "Creating…" : "Create election"}
          </button>
        </div>
      </form>
    </>
  );
}
