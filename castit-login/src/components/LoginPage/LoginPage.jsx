import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginWithGoogle, loginWithPassword, preloadGoogle } from "../../api.js";
import GoogleIcon from "../for free/GoogleIcon.jsx";
import Signs from "../for free/Signs.jsx";
import bg from "../../assets/heyho-visual-1AhvVECjjpk-unsplash.png";
import logo from "../../assets/castit_logo_white_text_transparent.png";
import "./LoginPage.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  // Load Google's script early so the popup opens instantly when the button is clicked
  useEffect(() => {
    preloadGoogle().catch(() => {});
  }, []);

  const run = async (signIn) => {
    setBusy(true);
    setError("");
    try {
      navigate(await signIn());
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    run(() => loginWithPassword(email, password));
  };

  const handleGoogle = () => run(loginWithGoogle);

  return (
    <main
      className="login d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{
        backgroundImage: `linear-gradient(rgba(35,33,24,.55), rgba(35,33,24,.55)), url(${bg})`,
      }}
    >
      <section className="login__panel w-100 rounded-5 border p-3 p-lg-4">
        <div className="row g-4 align-items-center">
          {/* Brand side (desktop only) */}
          <div className="col-lg-6 d-none d-lg-flex flex-column align-items-center text-center">
            <img src={logo} alt="CastIt" className="img-fluid login__logo" />
            <p className="small text-white-50 mb-4">Your voice. Your vote.</p>
            <Signs />
          </div>

          {/* Form side */}
          <div className="col-12 col-lg-6">
            <form
              className="login__card rounded-5 p-4 p-md-5 d-flex flex-column"
              onSubmit={handleSubmit}
            >
              <img
                src={logo}
                alt="CastIt"
                className="img-fluid login__logo-sm d-lg-none align-self-center mb-2"
              />

              <h1 className="login__title display-5 text-center mb-4">LOGIN</h1>

              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="email" className="form-label fs-5">
                  Email
                </label>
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

              <div className="mb-2">
                <label htmlFor="password" className="form-label fs-5">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="login__input form-control form-control-lg rounded-0 border-0"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              <Link to="/forgot-password" className="link-dark small text-end mb-3">
                Forgot Password?
              </Link>

              <button
                type="submit"
                disabled={busy}
                className="login__btn btn btn-lg rounded-pill shadow align-self-center px-5"
              >
                {busy ? "PLEASE WAIT…" : "LOGIN"}
              </button>

              <div className="d-flex align-items-center gap-3 my-4">
                <hr className="login__rule flex-grow-1 m-0" />
                <span className="fs-5">OR</span>
                <hr className="login__rule flex-grow-1 m-0" />
              </div>

              <button
                type="button"
                disabled={busy}
                className="login__btn btn btn-lg rounded-pill shadow d-flex align-items-center justify-content-center gap-2"
                onClick={handleGoogle}
              >
                <GoogleIcon />
                SIGN IN WITH GOOGLE
              </button>

              <p className="text-center mt-4 mb-0">
                New here?{" "}
                <Link to="/register" className="link-dark text-decoration-none">
                  Sign up Today
                </Link>
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
