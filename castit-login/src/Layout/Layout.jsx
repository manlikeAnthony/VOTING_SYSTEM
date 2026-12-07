import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { logout as endSession } from "../api.js";
import logo from "../assets/castit_logo_white_text_transparent.png";
import "./Layout.css";

const NAV = {
  admin: [
    { to: "/admin", label: "Overview", icon: "bi-grid", end: true },
    { to: "/admin/elections", label: "Elections", icon: "bi-pencil-square" },
    { to: "/admin/candidates", label: "Candidates", icon: "bi-people" },
    { to: "/admin/voters", label: "Voters", icon: "bi-person-vcard" },
    { to: "/admin/results", label: "Results", icon: "bi-bar-chart" },
    { to: "/admin/profile", label: "Profile", icon: "bi-person" },
  ],
  voter: [
    { to: "/voter", label: "Dashboard", icon: "bi-grid", end: true },
    { to: "/voter/elections", label: "Elections", icon: "bi-archive" },
    { to: "/voter/results", label: "Results", icon: "bi-bar-chart" },
    { to: "/voter/profile", label: "Profile", icon: "bi-person" },
    { to: "/voter/help", label: "Help", icon: "bi-info-lg" },
  ],
};

export default function Layout({ role = "admin" }) {
  const navigate = useNavigate();
  const isAdmin = role === "admin";

  const logout = () => {
    endSession();
    navigate("/");
  };

  return (
    <div className={`ci-app ci-${role} d-flex flex-column flex-md-row min-vh-100`}>
      <aside className="ci-sidebar d-flex flex-column flex-shrink-0 p-3">
        {/* Brand: old style for admin, logo image for voters */}
        {isAdmin ? (
          <>
            <Link to="/admin" className="d-inline-flex align-items-center gap-2 text-decoration-none">
              <span className="ci-brand-mark d-inline-flex align-items-center justify-content-center rounded-3">
                <i className="bi bi-check2-square" />
              </span>
              <span className="fs-4 fw-semibold text-white">
                Cast<span className="ci-it">It</span>
              </span>
            </Link>
            <div className="ci-admin-label">Admin</div>
          </>
        ) : (
          <Link to="/voter" className="d-inline-block mb-md-3">
            <img src={logo} alt="CastIt" className="ci-logo" />
          </Link>
        )}

        <nav className="nav flex-row flex-md-column flex-nowrap gap-1 mt-3 flex-grow-1 overflow-auto">
          {NAV[role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="ci-nav-link nav-link d-flex align-items-center gap-3"
            >
              <i className={`bi ${item.icon}`} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          className="ci-logout btn btn-link text-decoration-none d-flex align-items-center gap-3 mt-2"
          onClick={logout}
        >
          <i className="bi bi-box-arrow-right" />
          Log out
        </button>
      </aside>

      <main className="ci-main flex-grow-1 p-3 p-md-4">
        <Outlet />
      </main>
    </div>
  );
}
