import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BackLink from "../components/Shared/BackLink.jsx";

const VOTER_GROUPS = ["All registered students", "Active voters only", "Selected voter list"];

export default function CreateElection() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState("2026-11-23T08:00");
  const [end, setEnd] = useState("2026-11-25T18:00");
  const [positions, setPositions] = useState(["President", "General secretary", "Treasurer"]);
  const [adding, setAdding] = useState(false);
  const [newPosition, setNewPosition] = useState("");
  const [whoCanVote, setWhoCanVote] = useState(VOTER_GROUPS[0]);
  const [showResults, setShowResults] = useState(true);

  const addPosition = () => {
    const name = newPosition.trim();
    if (name && !positions.includes(name)) setPositions([...positions, name]);
    setNewPosition("");
    setAdding(false);
  };

  const submit = (status) => {
    // TODO: send to your API
    console.log(status, { title, description, start, end, positions, whoCanVote, showResults });
    navigate("..", { relative: "path" });
  };

  return (
    <>
      <BackLink>Back to elections</BackLink>
      <h1 className="h2 fw-semibold mb-3">Create election</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit("create");
        }}
      >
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
              <input id="start" type="datetime-local" className="form-control" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="col-md-6">
              <label htmlFor="end" className="form-label">End date and time</label>
              <input id="end" type="datetime-local" className="form-control" value={end} onChange={(e) => setEnd(e.target.value)} />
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
            <label htmlFor="who" className="form-label">Who can vote</label>
            <select id="who" className="form-select" value={whoCanVote} onChange={(e) => setWhoCanVote(e.target.value)}>
              {VOTER_GROUPS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="d-flex align-items-center justify-content-between">
            <label htmlFor="showResults">Show results to voters after closing</label>
            <div className="form-check form-switch m-0 ci-switch">
              <input
                id="showResults"
                className="form-check-input"
                type="checkbox"
                role="switch"
                checked={showResults}
                onChange={(e) => setShowResults(e.target.checked)}
              />
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => submit("draft")}>
            Save as draft
          </button>
          <button type="submit" className="btn btn-ci btn-lg">Create election</button>
        </div>
      </form>
    </>
  );
}
