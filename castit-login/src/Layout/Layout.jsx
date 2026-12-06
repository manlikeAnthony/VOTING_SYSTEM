import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import logo from "../assets/castit_logo_white_text_transparent.png";
import "./Layout.css";

const NAV = {
  admin: [
    { to: "/admin", label: "Dashboard", icon: "bi-grid", end: true },
    { to: "/admin/elections", label: "Elections", icon: "bi-archive" },
    { to: "/admin/candidates", label: "Candidates", icon: "bi-people" },
    { to: "/admin/voters", label: "Voters", icon: "bi-person-vcard" },
    { to: "/admin/results", label: "Results", icon: "bi-bar-chart" },
    { to: "/admin/profile", label: "Profile", icon: "bi-person" },
    { to: "/admin/help", label: "Help", icon: "bi-info-lg" },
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

  const logout = () => {
    // TODO: clear your auth token / session here
    navigate("/");
  };

  return (
    <div className="ci-app d-flex flex-column flex-md-row min-vh-100">
      <aside className="ci-sidebar d-flex flex-column flex-shrink-0 py-3">
        <div className="px-3 mb-md-4">
          <Link to={`/${role}`} className="d-inline-block">
            <img src={logo} alt="CastIt" className="ci-logo" />
          </Link>
          {role === "admin" && <div className="ci-admin-label">Admin</div>}
        </div>

        <nav className="nav flex-row flex-md-column flex-nowrap gap-md-1 flex-grow-1 overflow-auto">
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
          className="ci-logout btn btn-link text-decoration-none d-flex align-items-center gap-3 px-4 py-2 mt-2"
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
