import React, { useState } from "react";
import { api } from "../services/api.js";

const blank = () => ({ title: "", assignmentInstructions: "", criteria: [{ name: "", description: "" }] });

export default function Rubrics({ rubrics, onChanged }) {
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function setCriterion(i, key, value) {
    const criteria = form.criteria.map((c, j) => (j === i ? { ...c, [key]: value } : c));
    setForm({ ...form, criteria });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/rubrics", "POST", form);
      setForm(blank());
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Rubrics</h1>
      <form className="card" onSubmit={submit}>
        <h2>New rubric</h2>
        <label>
          Title
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} />
        </label>
        <label>
          Assignment instructions
          <textarea rows={3} value={form.assignmentInstructions} onChange={(e) => setForm({ ...form, assignmentInstructions: e.target.value })} required maxLength={3000} />
        </label>
        <h3>Criteria</h3>
        {form.criteria.map((c, i) => (
          <div className="row" key={i}>
            <label>
              Name
              <input value={c.name} onChange={(e) => setCriterion(i, "name", e.target.value)} required maxLength={80} />
            </label>
            <label style={{ flex: 2 }}>
              Description
              <input value={c.description} onChange={(e) => setCriterion(i, "description", e.target.value)} required maxLength={500} />
            </label>
            <button
              type="button"
              className="secondary"
              disabled={form.criteria.length === 1}
              onClick={() => setForm({ ...form, criteria: form.criteria.filter((_, j) => j !== i) })}
            >
              Remove
            </button>
          </div>
        ))}
        <p>
          <button type="button" className="secondary" onClick={() => setForm({ ...form, criteria: [...form.criteria, { name: "", description: "" }] })}>
            Add criterion
          </button>
        </p>
        {error && <p className="error">{error}</p>}
        <button disabled={busy}>{busy ? "Saving..." : "Save rubric"}</button>
      </form>

      <h2>Saved rubrics</h2>
      {rubrics.length === 0 && <p className="muted">No rubrics yet. Create one or run npm run seed in server/.</p>}
      {rubrics.map((r) => (
        <article key={r._id} className="card">
          <h3>{r.title}</h3>
          <p>{r.assignmentInstructions}</p>
          <ul>
            {r.criteria.map((c) => (
              <li key={c.name}>
                <strong>{c.name}</strong> - {c.description}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
