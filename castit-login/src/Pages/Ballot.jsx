import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { votingElection } from "../data/mockData.js";
import { initials, makeCode } from "../data/helpers.js";
import ReviewVote from "./ReviewVote.jsx";
import VoteSuccess from "./VoteSuccess.jsx";

const AVATARS = ["#6fa35f", "#a8ad5f", "#a8ad5f"];

// Runs the whole voting flow: ballot (one position at a time) -> review -> success
export default function Ballot() {
  const navigate = useNavigate();
  const election = votingElection;
  const total = election.positions.length;

  const [step, setStep] = useState("ballot");
  const [idx, setIdx] = useState(0);
  const [choices, setChoices] = useState({}); // { positionName: candidateId }
  const [code, setCode] = useState("");

  const position = election.positions[idx];
  const selected = choices[position.name];

  const next = () => (idx < total - 1 ? setIdx(idx + 1) : setStep("review"));
  const back = () => (idx > 0 ? setIdx(idx - 1) : navigate("..", { relative: "path" }));

  const change = (i) => {
    setIdx(i);
    setStep("ballot");
  };

  const submit = () => {
    // TODO: send `choices` to your API; use the code it returns
    setCode(makeCode());
    setStep("success");
  };

  if (step === "review") {
    return (
      <ReviewVote
        election={election}
        choices={choices}
        onChange={change}
        onBack={() => change(total - 1)}
        onSubmit={submit}
      />
    );
  }

  if (step === "success") return <VoteSuccess election={election} code={code} />;

  return (
    <>
      <div className="d-flex justify-content-between ci-leaf fw-semibold mb-2">
        <span>{election.shortTitle}</span>
        <span>Position {idx + 1} of {total}</span>
      </div>
      <div
        className="progress ci-progress ci-bar--win mb-4"
        role="progressbar"
        aria-valuenow={idx + 1}
        aria-valuemin="1"
        aria-valuemax={total}
      >
        <div className="progress-bar" style={{ width: `${((idx + 1) / total) * 100}%` }} />
      </div>

      <h1 className="h2 fw-semibold mb-0">{position.name}</h1>
      <p className="ci-muted mb-4">Select one candidate.</p>

      <div className="d-flex flex-column gap-3 mb-4" role="radiogroup" aria-label={position.name}>
        {position.candidates.map((c, i) => {
          const on = selected === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={`ci-choice d-flex align-items-center gap-3 p-3 ${on ? "ci-choice--on" : ""}`}
              onClick={() => setChoices({ ...choices, [position.name]: c.id })}
            >
              <span
                className="ci-avatar-lg rounded-circle d-flex align-items-center justify-content-center"
                style={{ background: AVATARS[i % AVATARS.length] }}
              >
                {initials(c.name)}
              </span>
              <span className="flex-grow-1">
                <span className="d-block fw-semibold fs-5">{c.name}</span>
                <span className="d-block ci-muted">{c.dept} • {c.level}</span>
              </span>
              <span className={`ci-radio ${on ? "ci-radio--on" : ""}`} />
            </button>
          );
        })}
      </div>

      <div className="d-flex justify-content-between">
        <button type="button" className="btn btn-ci-outline btn-lg px-4" onClick={back}>Back</button>
        <button type="button" className="btn btn-ci btn-lg px-4" disabled={!selected} onClick={next}>
          {idx < total - 1 ? "Next position" : "Review"}
        </button>
      </div>
    </>
  );
}
