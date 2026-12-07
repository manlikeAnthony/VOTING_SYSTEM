import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { logout } from "../../api.js";
import { voterUser, votingHistory } from "../../data/mockData.js";
import { initials } from "../../data/helpers.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import StatusBadge from "../../components/Shared/StatusBadge.jsx";

/* ---------- Voter (matches Figma) ---------- */
function Switch({ id, defaultChecked = true }) {
  return (
    <div className="form-check form-switch m-0 ci-switch">
      <input id={id} className="form-check-input" type="checkbox" role="switch" defaultChecked={defaultChecked} />
    </div>
  );
}

function VoterProfile() {
  const navigate = useNavigate();
  const u = voterUser;
  const details = [
    ["Full name", u.name],
    ["Age", u.age],
    ["Nationality", u.nationality],
    ["Phone number", u.phone],
  ];

  return (
    <>
      <div className="ci-card p-3 p-md-4 d-flex flex-wrap align-items-center gap-3 mb-3">
        <div className="ci-avatar-lg rounded-circle d-flex align-items-center justify-content-center" style={{ background: "#6fa35f", width: 84, height: 84 }}>
          {initials(u.name)}
        </div>
        <div className="flex-grow-1">
          <h1 className="h2 fw-semibold mb-0">{u.name}</h1>
          <div className="ci-muted">{u.email}</div>
          <StatusBadge status="verified" className="mt-1">
            <i className="bi bi-patch-check me-1" />
            Verified voter
          </StatusBadge>
        </div>
        <button type="button" className="btn btn-ci-outline btn-lg">Edit photo</button>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-lg-6">
          <div className="ci-card p-3 h-100">
            <h2 className="h6 fw-semibold mb-2">Personal Details</h2>
            <div className="ci-rows">
              {details.map(([label, value]) => (
                <div key={label} className="py-2">
                  <div className="ci-muted small">{label}</div>
                  <div className="fw-semibold ci-leaf">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ci-card p-3 h-100">
            <h2 className="h6 fw-semibold mb-2">Security</h2>
            <div className="ci-rows">
              <div className="d-flex align-items-center justify-content-between py-2">
                <div>
                  <div className="fw-semibold ci-leaf">Password</div>
                  <div className="ci-muted small">Changed 3 months ago</div>
                </div>
                <button type="button" className="btn btn-link ci-link p-0 text-decoration-none">Change</button>
              </div>
              <div className="d-flex align-items-center justify-content-between py-2">
                <label htmlFor="twoStep">
                  <div className="fw-semibold ci-leaf">Two-step verification</div>
                  <div className="ci-muted small">Code sent to your email</div>
                </label>
                <Switch id="twoStep" />
              </div>
              <div className="d-flex align-items-center justify-content-between py-2">
                <label htmlFor="reminders">
                  <div className="fw-semibold ci-leaf">Email reminders</div>
                  <div className="ci-muted small">Before elections close</div>
                </label>
                <Switch id="reminders" />
              </div>
              <div className="d-flex align-items-center justify-content-between py-2">
                <div>
                  <div className="fw-semibold ci-leaf">Active sessions</div>
                  <div className="ci-muted small">This device only</div>
                </div>
                <button type="button" className="btn btn-link ci-link p-0 text-decoration-none">View</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="ci-card p-3 mb-3">
        <h2 className="h6 fw-semibold mb-2">Voting history</h2>
        <div className="ci-rows">
          {votingHistory.map((v) => (
            <div key={v.code} className="d-flex align-items-center justify-content-between py-2">
              <div>
                <div className="fw-semibold ci-leaf">{v.title}</div>
                <div className="ci-muted small">Code {v.code}</div>
              </div>
              <StatusBadge status="voted">Voted</StatusBadge>
            </div>
          ))}
        </div>
      </div>

      <button type="button" className="btn btn-ci-outline btn-lg" onClick={() => { logout(); navigate("/"); }}>
        <i className="bi bi-box-arrow-right me-2" />
        Sign out
      </button>
    </>
  );
}

/* ---------- Admin (simple form, no Figma yet) ---------- */
function AdminProfile() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "Admin User", email: "admin@school.edu.ng" });
  const [saved, setSaved] = useState(false);

  const update = (key) => (e) => {
    setSaved(false);
    setForm({ ...form, [key]: e.target.value });
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Your admin account details." />
      <form
        className="ci-card p-3 p-md-4"
        style={{ maxWidth: 640 }}
        onSubmit={(e) => {
          e.preventDefault();
          // TODO: save profile via your API
          setSaved(true);
        }}
      >
        <div className="mb-3">
          <label htmlFor="name" className="form-label">Full name</label>
          <input id="name" className="form-control" value={form.name} onChange={update("name")} />
        </div>
        <div className="mb-4">
          <label htmlFor="email" className="form-label">Email</label>
          <input id="email" type="email" className="form-control" value={form.email} onChange={update("email")} />
        </div>
        <div className="d-flex flex-wrap align-items-center gap-3">
          <button type="submit" className="btn btn-ci btn-lg">Save changes</button>
          {saved && <span className="ci-muted">Saved</span>}
          <button type="button" className="btn btn-ci-outline btn-lg ms-auto" onClick={() => { logout(); navigate("/"); }}>
            <i className="bi bi-box-arrow-right me-2" />
            Log out
          </button>
        </div>
      </form>
    </>
  );
}

export default function Profile() {
  const { pathname } = useLocation();
  return pathname.startsWith("/admin") ? <AdminProfile /> : <VoterProfile />;
}
