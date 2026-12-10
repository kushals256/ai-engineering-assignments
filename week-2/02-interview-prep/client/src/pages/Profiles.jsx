import React, { useState } from "react";
import { api } from "../services/api.js";

const empty = { role: "", experienceLevel: "Beginner", topics: "" };

export default function Profiles({ profiles, selectedId, onSelect, onCreated }) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const topics = form.topics.split(",").map((t) => t.trim()).filter(Boolean);
      const created = await api("/profiles", "POST", { ...form, topics });
      setForm(empty);
      await onCreated();
      onSelect(created._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section>
      <h1>Interview profiles</h1>
      <form className="card" onSubmit={submit}>
        <h2>New profile</h2>
        <label>
          Role
          <input value={form.role} onChange={set("role")} placeholder="Frontend Developer" required maxLength={100} />
        </label>
        <label>
          Experience level
          <select value={form.experienceLevel} onChange={set("experienceLevel")}>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </label>
        <label>
          Topics (comma separated)
          <input value={form.topics} onChange={set("topics")} placeholder="JavaScript, React, browser APIs" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={busy}>{busy ? "Saving..." : "Save profile"}</button>
      </form>

      <h2>Saved profiles</h2>
      {profiles.length === 0 && <p className="muted">No profiles yet. Create one above or run npm run seed in server/.</p>}
      <div className="grid">
        {profiles.map((p) => (
          <article key={p._id} className={`card ${p._id === selectedId ? "selected" : ""}`}>
            <h3>{p.role}</h3>
            <p>
              <span className="badge">{p.experienceLevel}</span>
            </p>
            <p className="muted">{p.topics.join(", ")}</p>
            <button className="secondary" onClick={() => onSelect(p._id)} disabled={p._id === selectedId}>
              {p._id === selectedId ? "Selected" : "Use this profile"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
