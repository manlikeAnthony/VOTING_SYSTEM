import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import AuthShell from "./AuthShell.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="FORGOT PASSWORD" onSubmit={handleSubmit}>
      {sent ? (
        <>
          <p className="text-center">
            If an account exists for <strong>{email}</strong>, we've sent a link to reset the password.
            Check your inbox (and spam). The link expires after an hour.
          </p>
          <Link to="/" className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5 mt-2">
            BACK TO LOGIN
          </Link>
        </>
      ) : (
        <>
          <p className="text-center">Enter your email and we'll send you a link to choose a new password.</p>
          {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
          <div className="mb-4">
            <label htmlFor="email" className="form-label fs-5">Email</label>
            <input
              id="email"
              type="email"
              className="login__input form-control form-control-lg rounded-0 border-0"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <button type="submit" disabled={busy} className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5">
            {busy ? "SENDING…" : "SEND RESET LINK"}
          </button>
          <p className="text-center mt-4 mb-0">
            <Link to="/" className="link-dark text-decoration-none">Back to login</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
