import React, { useState } from "react";
import { api } from "../services/api.js";

const blank = { rubricId: "", projectName: "", summary: "", codeExcerpt: "" };

export default function Submissions({ rubrics, submissions, onChanged, onOpen }) {
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api("/submissions", "POST", { ...form, rubricId: form.rubricId || rubrics[0]?._id });
      setForm(blank);
      await onChanged();
      onOpen(created._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Submissions</h1>
      <form className="card" onSubmit={submit}>
        <h2>New synthetic submission</h2>
        <label>
          Rubric
          <select value={form.rubricId || rubrics[0]?._id || ""} onChange={set("rubricId")} required>
            {rubrics.map((r) => (
              <option key={r._id} value={r._id}>{r.title}</option>
            ))}
          </select>
        </label>
        <label>
          Project name
          <input value={form.projectName} onChange={set("projectName")} required maxLength={120} />
        </label>
        <label>
          Summary
          <textarea rows={3} value={form.summary} onChange={set("summary")} required maxLength={5000} />
        </label>
        <label>
          Code excerpt (optional)
          <textarea rows={8} className="code" value={form.codeExcerpt} onChange={set("codeExcerpt")} maxLength={10000} />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={busy || rubrics.length === 0}>{busy ? "Saving..." : "Save submission"}</button>
      </form>

      <h2>All submissions</h2>
      {submissions.length === 0 && <p className="muted">No submissions yet.</p>}
      {submissions.map((s) => (
        <article key={s._id} className="card spread">
          <div>
            <strong>{s.projectName}</strong>
            <div className="muted">{s.rubricId?.title || "Rubric missing"} - {s.codeExcerpt ? "has code excerpt" : "summary only"}</div>
          </div>
          <div className="actions">
            <span className={`badge ${s.status}`}>{s.status}</span>
            <button className="secondary" onClick={() => onOpen(s._id)}>Open</button>
          </div>
        </article>
      ))}
    </section>
  );
}
