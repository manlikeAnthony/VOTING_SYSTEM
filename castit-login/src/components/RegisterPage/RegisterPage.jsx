import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginWithGoogle, preloadGoogle } from "../../api.js";
import GoogleIcon from "../for free/GoogleIcon.jsx";
import Logo from "../for free/Logo.jsx";
import bg from "../../assets/heyho-visual-D4SjzbHv6pE-unsplash.png";
import side from "../../assets/spacepixel-creative-fvX-jX5x-hE-unsplash.png";
import "./RegisterPage.css";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });

  const [googleError, setGoogleError] = useState("");
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    preloadGoogle().catch(() => {});
  }, []);

  const handleGoogle = async () => {
    setGoogleBusy(true);
    setGoogleError("");
    try {
      navigate(await loginWithGoogle());
    } catch (err) {
      setGoogleError(err.message);
      setGoogleBusy(false);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const mismatch = form.confirm !== "" && form.password !== form.confirm;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mismatch) return;
    // TODO: call your register API here
    console.log("Register", form);
    navigate("/");
  };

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

              <div className="mb-3">
                <label htmlFor="name" className="form-label">Name</label>
                <input id="name" className="register__input form-control form-control-lg rounded-4 border-0" value={form.name} onChange={update("name")} autoComplete="name" required />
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

              <button type="submit" className="register__btn btn btn-lg rounded-pill shadow align-self-center px-5">
                SIGN UP
              </button>

              <div className="d-flex align-items-center gap-3 my-3">
                <hr className="flex-grow-1 m-0" />
                <span>OR</span>
                <hr className="flex-grow-1 m-0" />
              </div>

              {googleError && (
                <div className="alert alert-danger py-2" role="alert">
                  {googleError}
                </div>
              )}
              <button
                type="button"
                disabled={googleBusy}
                className="register__btn btn btn-lg rounded-pill shadow d-flex align-items-center justify-content-center gap-2"
                onClick={handleGoogle}
              >
                <GoogleIcon />
                {googleBusy ? "PLEASE WAIT…" : "CONTINUE WITH GOOGLE"}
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
