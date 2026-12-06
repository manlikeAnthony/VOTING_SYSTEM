import { useParams } from "react-router-dom";
import { resultDetails } from "../data/mockData.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import PositionResults from "../components/Shared/PositionResults.jsx";

// Voter view of a published result
export default function PublishedResult() {
  const { slug } = useParams();
  const d = resultDetails[slug];

  if (!d) {
    return (
      <>
        <BackLink>Back to results</BackLink>
        <h1 className="h2 fw-semibold">Results not found</h1>
      </>
    );
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div>
          <StatusBadge status="closed">Closed</StatusBadge>
          <h1 className="h2 fw-semibold mt-2 mb-1">{d.heading}: results</h1>
          <div className="ci-muted">{d.totalVotes} votes · {d.turnout} turnout</div>
        </div>
        <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => window.print()}>
          Export PDF
        </button>
      </div>

      <div className="d-flex flex-column gap-3 mb-4">
        {d.positions.map((p) => (
          <PositionResults key={p.name} position={p} />
        ))}
      </div>

      <p className="ci-muted px-2">Results are published by the election officer after voting closes.</p>
    </>
  );
}
