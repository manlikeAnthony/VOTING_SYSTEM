import { Navigate } from "react-router-dom";
import { getSession, homeFor } from "../../api.js";

// Wraps a portal: no token -> login page; wrong role -> that user's own portal.
export default function RequireAuth({ role, children }) {
  const session = getSession();
  if (!session?.token) return <Navigate to="/" replace />;
  const wanted = role === "admin" ? "ADMIN" : "VOTER";
  if (session.user?.role !== wanted) return <Navigate to={homeFor(session.user)} replace />;
  return children;
}
