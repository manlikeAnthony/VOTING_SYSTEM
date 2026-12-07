import { useEffect, useState } from "react";
import { api } from "../api.js";
import BackLink from "../components/Shared/BackLink.jsx";
import Note from "../components/Shared/Note.jsx";

const TOPICS = ["Logging in", "Voting problem", "Results", "My account", "Something else"];

export default function ContactSupport() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [election, setElection] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [elections, setElections] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/voter/elections")
      .then(setElections)
      .catch((err) => setError(err.message));
  }, []);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/support/contact", {
        method: "POST",
        body: { topic, electionId: election || null, message },
      });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <BackLink>Back to help center</BackLink>
      <h1 className="h2 fw-semibold mb-0">Contact support</h1>
      <p className="ci-muted mb-4">Tell us what happened and we’ll get back to you by email.</p>

      {sent ? (
        <div className="ci-card p-4 text-center mb-4">
          <i className="bi bi-check-circle fs-1 ci-leaf" />
          <h2 className="h5 fw-semibold mt-2">Message sent</h2>
          <p className="ci-muted mb-0">Our team usually replies within one day.</p>
        </div>
      ) : (
        <form className="ci-card p-3 p-md-4 mb-4" onSubmit={send}>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          <div className="mb-3">
            <label htmlFor="topic" className="form-label">Topic</label>
            <select id="topic" className="form-select ci-grey-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
              {TOPICS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div className="mb-3">
            <label htmlFor="election" className="form-label">Election (optional)</label>
            <select id="election" className="form-select ci-grey-input" value={election} onChange={(e) => setElection(e.target.value)}>
              <option value="">None</option>
              {elections.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>
          </div>

          <div className="mb-3">
            <label htmlFor="message" className="form-label">Message</label>
            <textarea
              id="message"
              rows={5}
              className="form-control ci-grey-input"
              placeholder="Describe the problem. Never include your password."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>

          <div>
            <button type="submit" disabled={busy} className="btn btn-ci btn-lg px-4">
              {busy ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>
      )}

      <Note>Support can never see who you voted for.</Note>
    </>
  );
}
