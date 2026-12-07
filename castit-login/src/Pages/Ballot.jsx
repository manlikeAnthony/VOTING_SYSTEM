import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { initials } from "../data/helpers.js";
import ReviewVote from "./ReviewVote.jsx";
import VoteSuccess from "./VoteSuccess.jsx";

const AVATARS = ["#6fa35f", "#a8ad5f", "#a8ad5f"];

export default function Ballot() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ballot, setBallot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [step, setStep] = useState("ballot");
  const [idx, setIdx] = useState(0);
  const [choices, setChoices] = useState({});
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setBallot(await api(`/voter/elections/${id}/ballot`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="ci-muted" role="status">Loading ballot…</p>;
  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        {error}
        <button type="button" className="btn btn-sm btn-outline-danger ms-3" onClick={load}>Try again</button>
      </div>
    );
  }

  const election = ballot.election;
  const positions = ballot.positions;
  const position = positions[idx];

  if (!ballot.canVote) {
    return (
      <div className="alert alert-info" role="status">
        Voting is not open for this election yet.
        <button type="button" className="btn btn-link" onClick={() => navigate("..", { relative: "path" })}>
          Back to election
        </button>
      </div>
    );
  }

  const change = (index) => {
    setIdx(index);
    setStep("ballot");
  };
  const back = () => (idx > 0 ? setIdx(idx - 1) : navigate("..", { relative: "path" }));

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const selections = positions.map((p) => ({
        positionId: p.id,
        candidateId: choices[p.id],
      }));
      setReceipt(await api(`/elections/${id}/ballots`, { method: "POST", body: { selections } }));
      setStep("success");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (step === "success") {
    return <VoteSuccess election={election} code={receipt.receiptId} />;
  }

  if (step === "review") {
    return (
      <>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <ReviewVote
          election={{ ...election, positions }}
          choices={choices}
          onChange={change}
          onBack={() => change(positions.length - 1)}
          onSubmit={submit}
          busy={busy}
        />
      </>
    );
  }

  return (
    <>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="d-flex justify-content-between ci-leaf fw-semibold mb-2">
        <span>{election.title}</span>
        <span>Position {idx + 1} of {positions.length}</span>
      </div>
      <div
        className="progress ci-progress ci-bar--win mb-4"
        role="progressbar"
        aria-valuenow={idx + 1}
        aria-valuemin="1"
        aria-valuemax={positions.length}
      >
        <div className="progress-bar" style={{ width: `${((idx + 1) / positions.length) * 100}%` }} />
      </div>

      <h1 className="h2 fw-semibold mb-0">{position.name}</h1>
      <p className="ci-muted mb-4">Select one candidate.</p>

      <div className="d-flex flex-column gap-3 mb-4" role="radiogroup" aria-label={position.name}>
        {position.candidates.map((candidate, i) => {
          const selected = choices[position.id] === candidate.id;
          return (
            <button
              key={candidate.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`ci-choice d-flex align-items-center gap-3 p-3 ${selected ? "ci-choice--on" : ""}`}
              onClick={() => setChoices({ ...choices, [position.id]: candidate.id })}
            >
              <span
                className="ci-avatar-lg rounded-circle d-flex align-items-center justify-content-center"
                style={{ background: AVATARS[i % AVATARS.length] }}
              >
                {initials(candidate.name)}
              </span>
              <span className="flex-grow-1 text-start">
                <span className="d-block fw-semibold fs-5">{candidate.name}</span>
                <span className="d-block ci-muted">{candidate.bio}</span>
              </span>
              <span className={`ci-radio ${selected ? "ci-radio--on" : ""}`} />
            </button>
          );
        })}
      </div>

      <div className="d-flex justify-content-between">
        <button type="button" className="btn btn-ci-outline btn-lg px-4" onClick={back}>Back</button>
        <button
          type="button"
          className="btn btn-ci btn-lg px-4"
          disabled={!choices[position.id]}
          onClick={() => (idx < positions.length - 1 ? setIdx(idx + 1) : setStep("review"))}
        >
          {idx < positions.length - 1 ? "Next position" : "Review"}
        </button>
      </div>
    </>
  );
}
