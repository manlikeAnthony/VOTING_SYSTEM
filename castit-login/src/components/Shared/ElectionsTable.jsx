import StatusBadge from "./StatusBadge.jsx";

export default function ElectionsTable({ rows }) {
  return (
    <div className="ci-card overflow-hidden">
      <div className="table-responsive">
        <table className="table ci-table align-middle mb-0">
          <thead>
            <tr>
              <th>Election</th>
              <th>Status</th>
              <th>Turnout</th>
              <th>Ends</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td className="fw-semibold">{e.name}</td>
                <td><StatusBadge status={e.status} /></td>
                <td>{e.turnout}</td>
                <td>{e.ends}</td>
                <td>{e.action ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
