import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, logout } from "../../api.js";
import { initials } from "../../data/helpers.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";

export default function Profile() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAdmin = pathname.startsWith("/admin");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((err) => setError(err.message));
  }, []);

  const signOut = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <>
      <PageHeader title="Profile" subtitle="Your account details and security." />
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!user && !error && <p className="ci-muted" role="status">Loading account…</p>}
      {user && (
        <>
          <div className="ci-card p-3 p-md-4 d-flex flex-wrap align-items-center gap-3 mb-3">
            <div className="ci-avatar-lg rounded-circle d-flex align-items-center justify-content-center" style={{ background: "#6fa35f", width: 84, height: 84 }}>
              {initials(user.name)}
            </div>
            <div className="flex-grow-1">
              <h1 className="h2 fw-semibold mb-0">{user.name}</h1>
              <div className="ci-muted">{user.email}</div>
              <span className="badge rounded-pill ci-badge mt-1">{isAdmin ? "Administrator" : "Student voter"}</span>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-lg-6">
              <div className="ci-card p-3 h-100">
                <h2 className="h6 fw-semibold mb-2">Account details</h2>
                <div className="ci-rows">
                  <div className="py-2">
                    <div className="ci-muted small">Full name</div>
                    <div className="fw-semibold ci-leaf">{user.name}</div>
                  </div>
                  <div className="py-2">
                    <div className="ci-muted small">Email</div>
                    <div className="fw-semibold ci-leaf">{user.email}</div>
                  </div>
                  {!isAdmin && (
                    <div className="py-2">
                      <div className="ci-muted small">Student number</div>
                      <div className="fw-semibold ci-leaf">{user.matricNumber || "—"}</div>
                    </div>
                  )}
                  <div className="py-2">
                    <div className="ci-muted small">Account status</div>
                    <div className="fw-semibold ci-leaf">{user.isActive ? "Active" : "Inactive"}</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="ci-card p-3 h-100">
                <h2 className="h6 fw-semibold mb-2">Security</h2>
                <p className="ci-muted">Reset your password using a secure, time-limited link sent to your account email.</p>
                <Link to="/forgot-password" className="btn btn-ci-outline">Reset password</Link>
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-ci-outline btn-lg" onClick={signOut}>
            <i className="bi bi-box-arrow-right me-2" />Sign out
          </button>
        </>
      )}
    </>
  );
}
