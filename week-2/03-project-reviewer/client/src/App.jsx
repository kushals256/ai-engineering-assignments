import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import Rubrics from "./pages/Rubrics.jsx";
import Submissions from "./pages/Submissions.jsx";
import ReviewDashboard from "./pages/ReviewDashboard.jsx";

const PAGES = ["Review", "Submissions", "Rubrics"];

export default function App() {
  const [page, setPage] = useState("Review");
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedId, setSelectedIdState] = useState(() => localStorage.getItem("submissionId") || "");
  const [error, setError] = useState("");

  function setSelectedId(id) {
    setSelectedIdState(id);
    localStorage.setItem("submissionId", id);
  }

  async function load() {
    try {
      setError("");
      const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
      setRubrics(r);
      setSubmissions(s);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Project <span>Reviewer</span>
        </div>
        <small>INSTRUCTOR DASHBOARD</small>
        <nav>
          {PAGES.map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>
              {p}
            </button>
          ))}
        </nav>
        <div className="current">
          <small>Synthetic data only</small>
          <span>{submissions.filter((s) => s.status === "pending").length} pending / {submissions.length} submissions</span>
        </div>
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error} <button className="secondary" onClick={load}>Retry</button>
          </div>
        )}
        {page === "Rubrics" && <Rubrics rubrics={rubrics} onChanged={load} />}
        {page === "Submissions" && (
          <Submissions
            rubrics={rubrics}
            submissions={submissions}
            onChanged={load}
            onOpen={(id) => {
              setSelectedId(id);
              setPage("Review");
            }}
          />
        )}
        {page === "Review" && (
          <ReviewDashboard submissions={submissions} rubrics={rubrics} selectedId={selectedId} onSelect={setSelectedId} onChanged={load} />
        )}
      </main>
    </div>
  );
}
