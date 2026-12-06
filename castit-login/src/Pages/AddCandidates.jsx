import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { elections, positions } from "../data/mockData.js";
import BackLink from "../components/Shared/BackLink.jsx";

export default function AddCandidates() {
  const navigate = useNavigate();
  const [photo, setPhoto] = useState(null);
  const [name, setName] = useState("");
  const [election, setElection] = useState(elections[0].name);
  const [position, setPosition] = useState(positions[0]);
  const [manifesto, setManifesto] = useState("");

  const goBack = () => navigate("..", { relative: "path" });

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (file && file.size <= 2 * 1024 * 1024) setPhoto(URL.createObjectURL(file));
    else if (file) alert("Photo must be under 2 MB.");
  };

  const save = (e) => {
    e.preventDefault();
    // TODO: send to your API
    console.log("Save candidate", { name, election, position, manifesto });
    goBack();
  };

  return (
    <>
      <BackLink>Back to candidates</BackLink>
      <h1 className="h2 fw-semibold mb-3">Add candidate</h1>

      <form onSubmit={save}>
        <div className="ci-card p-3 p-md-4 mb-3">
          <div className="d-flex align-items-center gap-3 mb-3">
            <label htmlFor="photo" className="ci-upload rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 mb-0">
              {photo ? <img src={photo} alt="Candidate preview" /> : <i className="bi bi-camera" />}
            </label>
            <input id="photo" type="file" accept="image/png,image/jpeg" className="d-none" onChange={onPhoto} />
            <div>
              <div className="fw-semibold">Upload photo</div>
              <div className="ci-muted">JPG or PNG, square, under 2 MB</div>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="name" className="form-label">Full name</label>
            <input id="name" className="form-control" placeholder="Chidi Okafor" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label htmlFor="election" className="form-label">Election</label>
              <select id="election" className="form-select" value={election} onChange={(e) => setElection(e.target.value)}>
                {elections.map((e) => <option key={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="position" className="form-label">Position</label>
              <select id="position" className="form-select" value={position} onChange={(e) => setPosition(e.target.value)}>
                {positions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="manifesto" className="form-label">Short manifesto</label>
            <textarea
              id="manifesto"
              rows={4}
              className="form-control"
              placeholder="Write a few lines voters will see on the ballot."
              value={manifesto}
              onChange={(e) => setManifesto(e.target.value)}
            />
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-ci-outline btn-lg" onClick={goBack}>Cancel</button>
          <button type="submit" className="btn btn-ci btn-lg">Save candidate</button>
        </div>
      </form>
    </>
  );
}
