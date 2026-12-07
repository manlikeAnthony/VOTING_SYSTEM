import Note from "../components/Shared/Note.jsx";

export default function ReviewVote({ election, choices, onChange, onBack, onSubmit, busy }) {
  return (
    <>
      <h1 className="h2 fw-semibold mb-0">Review your choices</h1>
      <p className="ci-muted mb-4">Check everything before you submit.</p>

      <div className="ci-card ci-rows px-3 mb-4">
        {election.positions.map((p, i) => {
          const chosen = p.candidates.find((c) => c.id === choices[p.id]);
          return (
            <div key={p.id} className="d-flex align-items-center justify-content-between py-3">
              <div>
                <div className="ci-leaf small">{p.name}</div>
                <div className="fw-semibold fs-5">{chosen?.name ?? "No choice"}</div>
              </div>
              <button type="button" className="btn btn-link ci-link p-0 text-decoration-none" onClick={() => onChange(i)}>
                Change
              </button>
            </div>
          );
        })}
      </div>

      <Note className="mb-5">Your vote is secret. Once submitted, it can’t be changed.</Note>

      <div className="d-flex justify-content-between">
        <button type="button" className="btn btn-ci-outline btn-lg px-4" onClick={onBack}>Back</button>
        <button type="button" className="btn btn-ci btn-lg px-4" disabled={busy} onClick={onSubmit}>
          {busy ? "Submitting…" : "Submit my vote"}
        </button>
      </div>
    </>
  );
}
