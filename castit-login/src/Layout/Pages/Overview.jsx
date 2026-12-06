import { Link } from "react-router-dom";
import { stats, elections, voterUser } from "../../data/mockData.js";
import { initials as getInitials } from "../../data/helpers.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import ElectionsTable from "../../components/Shared/ElectionsTable.jsx";
import Note from "../../components/Shared/Note.jsx";
import { OpenElectionCard, UpcomingList, PastList } from "../../components/Shared/VoterSections.jsx";

function AdminDashboard() {
  return (
    <>
      <PageHeader title="Dashboard">
        <Link to="/admin/elections/new" className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />
          Create election
        </Link>
      </PageHeader>

      <div className="row row-cols-2 row-cols-lg-4 g-3 mb-4">
        {stats.map((s) => (
          <div className="col" key={s.label}>
            <div className="ci-card p-3 h-100">
              <div className="ci-muted small">{s.label}</div>
              <div className="fs-2 fw-semibold">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="h5 fw-semibold mb-2">Elections</h2>
      <div className="mb-4">
        <ElectionsTable rows={elections} />
      </div>

      <h2 className="h5 fw-semibold mb-2">Quick actions</h2>
      <div className="d-flex flex-wrap gap-2">
        <Link to="/admin/candidates/new" className="btn btn-ci-outline">
          <i className="bi bi-person-plus me-2" />
          Add candidate
        </Link>
        <button type="button" className="btn btn-ci-outline">
          <i className="bi bi-upload me-2" />
          Import voters
        </button>
        <Link to="/admin/results" className="btn btn-ci-outline">
          <i className="bi bi-bar-chart me-2" />
          View results
        </Link>
      </div>
    </>
  );
}

function VoterDashboard() {
  const stat = (label, value, extra = "") => (
    <div className="col">
      <div className="ci-card p-3 h-100">
        <div className="ci-leaf">{label}</div>
        <div className={`fs-2 fw-bold ci-leaf ${extra}`}>{value}</div>
      </div>
    </div>
  );

  return (
    <>
      <div className="d-flex align-items-start justify-content-between mb-3">
        <div>
          <h1 className="h2 fw-semibold mb-0">Hello, {voterUser.firstName}</h1>
          <p className="ci-muted mb-0">You have 1 election open.</p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <i className="bi bi-bell fs-4 ci-leaf" aria-label="Notifications" />
          <div className="ci-avatar-sm rounded-circle d-flex align-items-center justify-content-center">
            {getInitials(voterUser.name)}
          </div>
        </div>
      </div>

      <OpenElectionCard />

      <div className="row row-cols-1 row-cols-sm-3 g-3 my-1">
        {stat("Active", "1")}
        {stat("Upcoming", "2")}
        {stat("Your status", "Not yet voted", "ci-gold fs-4 pt-1")}
      </div>

      <h2 className="h5 ci-leaf fw-semibold mt-4 mb-2">Upcoming elections</h2>
      <UpcomingList />

      <h2 className="h5 ci-leaf fw-semibold mt-4 mb-2">Past elections</h2>
      <PastList />

      <Note className="mt-4">Your vote is private. Nobody can see who you chose.</Note>
    </>
  );
}

export default function Overview({ role = "admin" }) {
  return role === "admin" ? <AdminDashboard /> : <VoterDashboard />;
}
