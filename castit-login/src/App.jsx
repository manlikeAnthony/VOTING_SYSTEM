import { Route, Routes } from "react-router-dom";

import LoginPage from "./components/LoginPage/LoginPage.jsx";
import RegisterPage from "./components/RegisterPage/RegisterPage.jsx";

import Layout from "./Layout/Layout.jsx";
import Overview from "./Layout/Pages/Overview.jsx";
import Election from "./Layout/Pages/Election.jsx";
import Candidates from "./Layout/Pages/Candidates.jsx";
import Voters from "./Layout/Pages/Voters.jsx";
import Results from "./Layout/Pages/Results.jsx";
import Profile from "./Layout/Pages/Profile.jsx";
import Help from "./Layout/Pages/Help.jsx";

import CreateElection from "./Pages/CreateElection.jsx";
import AddCandidates from "./Pages/AddCandidates.jsx";
import ElectionOpened from "./Pages/ElectionOpened.jsx";
import Ballot from "./Pages/Ballot.jsx";
import PublishedResult from "./Pages/PublishedResult.jsx";
import AdminResultDetail from "./Pages/AdminResultDetail.jsx";
import ExportPublish from "./Pages/ExportPublish.jsx";
import ContactSupport from "./Pages/ContactSupport.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Admin portal */}
      <Route path="/admin" element={<Layout role="admin" />}>
        <Route index element={<Overview role="admin" />} />
        <Route path="elections" element={<Election role="admin" />} />
        <Route path="elections/new" element={<CreateElection />} />
        <Route path="candidates" element={<Candidates role="admin" />} />
        <Route path="candidates/new" element={<AddCandidates />} />
        <Route path="voters" element={<Voters />} />
        <Route path="results" element={<Results role="admin" />} />
        <Route path="results/:slug" element={<AdminResultDetail />} />
        <Route path="results/:slug/publish" element={<ExportPublish />} />
        <Route path="profile" element={<Profile />} />
        <Route path="help" element={<Help />} />
        <Route path="help/contact" element={<ContactSupport />} />
      </Route>

      {/* Voter portal */}
      <Route path="/voter" element={<Layout role="voter" />}>
        <Route index element={<Overview role="voter" />} />
        <Route path="elections" element={<Election role="voter" />} />
        <Route path="elections/:id" element={<ElectionOpened />} />
        <Route path="elections/:id/vote" element={<Ballot />} />
        <Route path="results" element={<Results role="voter" />} />
        <Route path="results/:slug" element={<PublishedResult />} />
        <Route path="profile" element={<Profile />} />
        <Route path="help" element={<Help />} />
        <Route path="help/contact" element={<ContactSupport />} />
      </Route>
    </Routes>
  );
}
