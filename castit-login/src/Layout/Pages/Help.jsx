import { useState } from "react";
import { Link } from "react-router-dom";
import { faqs, faqCategories } from "../../data/mockData.js";

export default function Help() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");

  const q = query.trim().toLowerCase();
  const shown = faqs.filter(
    (f) => (cat === "All" || f.cat === cat) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q))
  );

  return (
    <>
      <h1 className="h2 fw-semibold mb-0">How can we help?</h1>
      <p className="ci-muted">Find answers about voting, results and your account.</p>

      <div className="input-group mb-3">
        <span className="input-group-text border-end-0"><i className="bi bi-search" /></span>
        <input
          type="search"
          className="form-control border-start-0"
          placeholder="Search for a question"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {faqCategories.map((c) => (
          <button
            key={c}
            type="button"
            className={`btn ci-chip ${cat === c ? "active" : ""}`}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="ci-card ci-rows mb-4">
        {shown.map((f) => (
          <div key={f.q} className="p-3">
            <div className="fw-semibold">{f.q}</div>
            <div className="ci-muted">{f.a}</div>
          </div>
        ))}
        {shown.length === 0 && <div className="p-3 ci-muted">No questions match your search.</div>}
      </div>

      <div className="ci-note d-flex flex-wrap align-items-center justify-content-between gap-3 p-3">
        <div>
          <div className="fw-semibold">Still need help?</div>
          <div>Our team usually replies within one day.</div>
        </div>
        <Link to="contact" className="btn btn-ci btn-lg">Contact support</Link>
      </div>
    </>
  );
}
