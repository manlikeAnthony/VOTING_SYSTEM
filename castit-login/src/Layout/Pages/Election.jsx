import { Link } from "react-router-dom";
import { elections } from "../../data/mockData.js";
import PageHeader from "../../components/Shared/PageHeader.jsx";
import ElectionsTable from "../../components/Shared/ElectionsTable.jsx";
import { OpenElectionCard, UpcomingList, PastList } from "../../components/Shared/VoterSections.jsx";

function VoterElections() {
  return (
    <>
      <PageHeader title="Elections" subtitle="Vote in open elections and see what's coming up." />
      <OpenElectionCard />
      <h2 className="h5 ci-leaf fw-semibold mt-4 mb-2">Upcoming elections</h2>
      <UpcomingList />
      <h2 className="h5 ci-leaf fw-semibold mt-4 mb-2">Past elections</h2>
      <PastList />
    </>
  );
}

export default function Election({ role = "admin" }) {
  if (role === "voter") return <VoterElections />;

  return (
    <>
      <PageHeader title="Elections">
        <Link to="/admin/elections/new" className="btn btn-ci btn-lg">
          <i className="bi bi-plus-lg me-2" />
          Create election
        </Link>
      </PageHeader>
      <ElectionsTable rows={elections} />
    </>
  );
}
