import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { resultDetails, resultsRows } from "../data/mockData.js";
import BackLink from "../components/Shared/BackLink.jsx";
import StatusBadge from "../components/Shared/StatusBadge.jsx";
import PositionResults from "../components/Shared/PositionResults.jsx";

// Admin view of one election's results (review, export, publish)
export default function AdminResultDetail() {
  const { slug } = useParams();
  const d = resultDetails[slug];
  const row = resultsRows.find((r) => r.slug === slug);
  const [active, setActive] = useState(0);

  if (!d) {
    return (
      <>
        <BackLink>Back to results</BackLink>
        <h1 className="h2 fw-semibold">Results not found</h1>
      </>
    );
  }

  const published = row?.state === "published";

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
        <div>
          <StatusBadge status={published ? "published" : "closed"}>
            {published ? "Published" : "Closed"}
          </StatusBadge>
          <h1 className="h2 fw-semibold mt-2 mb-1">{d.heading}</h1>
          <div className="ci-muted">{d.ended}</div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="publish" className="btn btn-ci-outline btn-lg px-4">Export</Link>
          {!published && <Link to="publish" className="btn btn-ci btn-lg px-4">Publish results</Link>}
        </div>
      </div>

      <div className="row row-cols-2 row-cols-lg-4 g-3 mb-3">
        {[
          ["Total Votes", d.totalVotes],
          ["Turnout", d.turnout],
          ["Abstained", d.abstained],
          ["Positions", d.positions.length],
        ].map(([label, value]) => (
          <div className="col" key={label}>
            <div className="ci-card p-3 h-100">
              <div className="ci-leaf">{label}</div>
              <div className="fs-2 fw-bold ci-leaf">{value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {d.positions.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={`btn ci-chip ${active === i ? "active" : ""}`}
            onClick={() => setActive(i)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <PositionResults position={d.positions[active]} />
    </>
  );
}
