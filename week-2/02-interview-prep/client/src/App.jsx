import React, { useEffect, useState } from "react";
import { api } from "./services/api.js";
import Profiles from "./pages/Profiles.jsx";
import Practice from "./pages/Practice.jsx";
import History from "./pages/History.jsx";

const PAGES = ["Profiles", "Practice", "History"];

export default function App() {
  const [page, setPage] = useState("Profiles");
  const [profiles, setProfiles] = useState([]);
  // Remember the selected profile across refreshes.
  const [profileId, setProfileIdState] = useState(() => localStorage.getItem("profileId") || "");
  const [error, setError] = useState("");

  function setProfileId(id) {
    setProfileIdState(id);
    localStorage.setItem("profileId", id);
  }

  async function loadProfiles() {
    try {
      setError("");
      const list = await api("/profiles");
      setProfiles(list);
      if (!list.some((p) => p._id === profileId)) setProfileId(list[0]?._id || "");
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  const selected = profiles.find((p) => p._id === profileId);

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Interview <span>Prep</span>
        </div>
        <small>PRACTICE WORKSPACE</small>
        <nav>
          {PAGES.map((p) => (
            <button key={p} className={page === p ? "active" : ""} onClick={() => setPage(p)}>
              {p}
            </button>
          ))}
        </nav>
        {selected && (
          <div className="current">
            <small>Selected profile</small>
            <strong>{selected.role}</strong>
            <span>{selected.experienceLevel}</span>
          </div>
        )}
      </aside>
      <main>
        {error && (
          <div role="alert" className="error">
            {error} <button className="secondary" onClick={loadProfiles}>Retry</button>
          </div>
        )}
        {page !== "Profiles" && profiles.length > 0 && (
          <label className="picker">
            Profile
            <select value={profileId} onChange={(e) => setProfileId(e.target.value)}>
              {profiles.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.role} - {p.experienceLevel} ({p.topics.join(", ")})
                </option>
              ))}
            </select>
          </label>
        )}
        {page === "Profiles" && (
          <Profiles profiles={profiles} selectedId={profileId} onSelect={setProfileId} onCreated={loadProfiles} />
        )}
        {page === "Practice" && <Practice profile={selected} />}
        {page === "History" && <History profile={selected} />}
      </main>
    </div>
  );
}
