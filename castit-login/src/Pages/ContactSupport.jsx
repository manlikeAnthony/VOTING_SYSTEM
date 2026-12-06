import { useState } from "react";
import { elections } from "../data/mockData.js";
import BackLink from "../components/Shared/BackLink.jsx";
import Note from "../components/Shared/Note.jsx";

const TOPICS = ["Logging in", "Voting problem", "Results", "My account", "Something else"];

export default function ContactSupport() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [election, setElection] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [sent, setSent] = useState(false);

  const send = (e) => {
    e.preventDefault();
    // TODO: send to your support API
    console.log("Support", { topic, election, message, file: file?.name });
    setSent(true);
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
              {elections.map((e) => <option key={e.id}>{e.name}</option>)}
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

          <label htmlFor="shot" className="ci-muted d-inline-flex align-items-center gap-2 mb-3" style={{ cursor: "pointer" }}>
            <i className="bi bi-paperclip fs-5" />
            {file ? file.name : "Attach a screenshot (optional)"}
          </label>
          <input id="shot" type="file" accept="image/*" className="d-none" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

          <div>
            <button type="submit" className="btn btn-ci btn-lg px-4">Send message</button>
          </div>
        </form>
      )}

      <Note>Support can never see who you voted for.</Note>
    </>
  );
}
