import { Link } from "react-router-dom";

export default function VoteSuccess({ election, code }) {
  return (
    <div className="text-center mx-auto pt-3 pt-md-4" style={{ maxWidth: 560 }}>
      <i className="bi bi-patch-check" style={{ fontSize: "5.5rem", color: "#3f9a3a", lineHeight: 1 }} />

      <h1 className="h2 fw-semibold mt-2">Your vote has been recorded</h1>
      <p className="ci-muted">Thank you for taking part in the {election.shortTitle}.</p>

      <div className="ci-card py-4 px-3 my-4 mx-auto" style={{ maxWidth: 380, borderRadius: "1.5rem" }}>
        <div className="ci-muted">Confirmation code</div>
        <div className="fs-2 fw-semibold" style={{ fontFamily: "'DM Sans', sans-serif", letterSpacing: "0.04em" }}>
          {code}
        </div>
      </div>

      <p className="ci-muted mb-4">Keep this code as proof you voted. It doesn’t show who you chose.</p>
      <Link to="/voter" className="btn btn-ci btn-lg px-4">Back to dashboard</Link>
    </div>
  );
}
