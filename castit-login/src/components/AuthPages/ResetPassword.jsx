import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api.js";
import AuthShell from "./AuthShell.jsx";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const uid = params.get("uid");
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [linkBad, setLinkBad] = useState(!uid || !token);

  const mismatch = confirm !== "" && password !== confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mismatch) return;
    setBusy(true);
    setError("");
    try {
      await api("/auth/reset-password", { method: "POST", body: { uid, token, newPassword: password } });
      setDone(true);
    } catch (err) {
      if (err.code === "INVALID_RESET_LINK") setLinkBad(true);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (linkBad) {
    return (
      <AuthShell title="LINK EXPIRED" onSubmit={(e) => e.preventDefault()}>
        <p className="text-center">This reset link is invalid or has expired.</p>
        <Link to="/forgot-password" className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5">
          REQUEST A NEW LINK
        </Link>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell title="PASSWORD CHANGED" onSubmit={(e) => e.preventDefault()}>
        <p className="text-center">Your password has been updated. You can log in with it now.</p>
        <Link to="/" className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5">
          GO TO LOGIN
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="NEW PASSWORD" onSubmit={handleSubmit}>
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      <div className="mb-3">
        <label htmlFor="password" className="form-label fs-5">New password</label>
        <input
          id="password"
          type="password"
          className="login__input form-control form-control-lg rounded-0 border-0"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <div className="form-text text-dark">At least 8 characters.</div>
      </div>
      <div className="mb-4">
        <label htmlFor="confirm" className="form-label fs-5">Confirm password</label>
        <input
          id="confirm"
          type="password"
          className={`login__input form-control form-control-lg rounded-0 border-0 ${mismatch ? "is-invalid" : ""}`}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
        />
        <div className="invalid-feedback">Passwords don’t match.</div>
      </div>
      <button type="submit" disabled={busy || mismatch} className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5">
        {busy ? "SAVING…" : "CHANGE PASSWORD"}
      </button>
    </AuthShell>
  );
}
