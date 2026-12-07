import bg from "../../assets/heyho-visual-1AhvVECjjpk-unsplash.png";
import logo from "../../assets/castit_logo_white_text_transparent.png";
import "../LoginPage/LoginPage.css";

// Same look as the login page, but a single centred card (used by forgot/reset password).
export default function AuthShell({ title, children, onSubmit }) {
  return (
    <main
      className="login d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{ backgroundImage: `linear-gradient(rgba(35,33,24,.55), rgba(35,33,24,.55)), url(${bg})` }}
    >
      <section className="login__panel w-100 rounded-5 border p-3 p-lg-4" style={{ maxWidth: 560 }}>
        <img src={logo} alt="CastIt" className="img-fluid login__logo-sm d-block mx-auto mb-3" />
        <form className="login__card rounded-5 p-4 p-md-5 d-flex flex-column" onSubmit={onSubmit}>
          <h1 className="login__title display-6 text-center mb-4">{title}</h1>
          {children}
        </form>
      </section>
    </main>
  );
}
