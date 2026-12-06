import { Link } from "react-router-dom";

// ".." with relative="path" drops the last URL segment,
// e.g. /admin/candidates/new -> /admin/candidates
export default function BackLink({ children }) {
  return (
    <Link
      to=".."
      relative="path"
      className="ci-back d-inline-flex align-items-center gap-2 text-decoration-none mb-1"
    >
      <i className="bi bi-arrow-left" />
      {children}
    </Link>
  );
}
