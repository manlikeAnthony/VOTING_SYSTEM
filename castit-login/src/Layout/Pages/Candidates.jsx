import { useState } from "react";
import { Link } from "react-router-dom";
import { candidates, positions, elections, avatarColors } from "../../data/mockData.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";

const initials = (name) =>
  name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default function Candidates({ role = "admin" }) {
  const isAdmin = role === "admin";
  const [list, setList] = useState(candidates);
  const [position, setPosition] = useState(positions[0]);
  const [election, setElection] = useState(elections[0].name);

  const shown = list.filter((c) => c.position === position);
  const remove = (id) => setList((l) => l.filter((c) => c.id !== id));

  return (
    <>
      <PageHeader title="Candidates">
        {isAdmin && (
          <Link to="new" className="btn btn-ci btn-lg">
            <i className="bi bi-plus-lg me-2" />
            Add candidate
          </Link>
        )}
      </PageHeader>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <select
          className="form-select w-auto"
          value={election}
          onChange={(e) => setElection(e.target.value)}
          aria-label="Election"
        >
          {elections.map((e) => (
            <option key={e.id}>{e.name}</option>
          ))}
        </select>

        <div className="d-flex flex-wrap gap-2">
          {positions.map((p) => (
            <button
              key={p}
              type="button"
              className={`btn ci-chip ${position === p ? "active" : ""}`}
              onClick={() => setPosition(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
        {shown.map((c, i) => (
          <div className="col" key={c.id}>
            <div className="ci-card text-center p-3 h-100">
              <div
                className="ci-avatar rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2"
                style={{ background: avatarColors[i % avatarColors.length] }}
              >
                {initials(c.name)}
              </div>
              <div className="fw-semibold">{c.name}</div>
              <div className="ci-muted mb-2">{c.position}</div>

              {/* Edit / delete are admin-only; voters just view */}
              {isAdmin && (
                <div className="d-flex justify-content-center gap-2">
                  <Link to="new" className="btn btn-link ci-back fs-5 py-0" aria-label={`Edit ${c.name}`}>
                    <i className="bi bi-pencil" />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-link ci-back fs-5 py-0"
                    aria-label={`Delete ${c.name}`}
                    onClick={() => remove(c.id)}
                  >
                    <i className="bi bi-trash" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isAdmin && (
          <div className="col">
            <Link
              to="new"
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
