import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerVoter } from "../../api.js";
import Logo from "../for free/Logo.jsx";
import bg from "../../assets/heyho-visual-D4SjzbHv6pE-unsplash.png";
import side from "../../assets/spacepixel-creative-fvX-jX5x-hE-unsplash.png";
import "./RegisterPage.css";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", matricNumber: "", password: "", confirm: "" });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return;
    setBusy(true);
    setError("");
    try {
      navigate(await registerVoter(form));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const mismatch = form.confirm !== "" && form.password !== form.confirm;

  return (
    <main
      className="register d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{ backgroundImage: `url(${bg})` }}
    >
      <section className="register__panel w-100 rounded-5 p-3 p-lg-4">
        <div className="row g-4 align-items-stretch">
          {/* Brand + illustration (desktop only) */}
          <div className="col-lg-5 d-none d-lg-flex flex-column gap-3">
            <Logo />
            <img src={side} alt="" className="register__art rounded-5 w-100 flex-grow-1" />
          </div>

          {/* Form */}
          <div className="col-12 col-lg-7">
            <form
              className="register__card rounded-5 p-4 p-md-5 h-100 d-flex flex-column"
              onSubmit={handleSubmit}
            >
              <div className="d-lg-none mb-3">
                <Logo size={44} />
              </div>

              <h1 className="register__title display-5 text-center mb-4">REGISTER</h1>

              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="name" className="form-label">Name</label>
                <input id="name" className="register__input form-control form-control-lg rounded-4 border-0" value={form.name} onChange={update("name")} autoComplete="name" required />
              </div>

              <div className="mb-3">
                <label htmlFor="matricNumber" className="form-label">Student number</label>
                <input id="matricNumber" className="register__input form-control form-control-lg rounded-4 border-0" value={form.matricNumber} onChange={update("matricNumber")} autoComplete="off" required />
              </div>

              <div className="mb-3">
                <label htmlFor="email" className="form-label">Email</label>
                <input id="email" type="email" className="register__input form-control form-control-lg rounded-4 border-0" value={form.email} onChange={update("email")} autoComplete="email" required />
              </div>

              <div className="mb-3">
                <label htmlFor="password" className="form-label">Password</label>
                <input id="password" type="password" className="register__input form-control form-control-lg rounded-4 border-0" value={form.password} onChange={update("password")} autoComplete="new-password" minLength={8} required />
              </div>

              <div className="mb-4">
                <label htmlFor="confirm" className="form-label">Confirm Password</label>
                <input
                  id="confirm"
                  type="password"
                  className={`register__input form-control form-control-lg rounded-4 border-0 ${mismatch ? "is-invalid" : ""}`}
                  value={form.confirm}
                  onChange={update("confirm")}
                  autoComplete="new-password"
                  required
                />
                <div className="invalid-feedback">Passwords don’t match.</div>
              </div>

              <button type="submit" disabled={busy || mismatch} className="register__btn btn btn-lg rounded-pill shadow align-self-center px-5">
                {busy ? "PLEASE WAIT…" : "CREATE STUDENT ACCOUNT"}
              </button>

              <p className="text-center mt-3 mb-0">
                Already Signed Up?{" "}
                <Link to="/" className="link-dark text-decoration-none ms-1">Login</Link>
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
