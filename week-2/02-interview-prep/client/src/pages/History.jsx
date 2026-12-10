import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function History({ profile }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    if (!profile) return;
    setLoading(true);
    setError("");
    try {
      setReviews(await api(`/profiles/${profile._id}/reviews`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setReviews([]);
    load();
  }, [profile?._id]);

  if (!profile) return <p className="muted">Create or select a profile first.</p>;

  return (
    <section>
      <h1>Feedback history</h1>
      <button className="secondary" onClick={load} disabled={loading}>
        {loading ? "Loading..." : "Refresh"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {!loading && reviews.length === 0 && <p className="muted">No saved reviews for this profile yet.</p>}
      {reviews.map((r) => (
        <article key={r._id} className="card">
          <header className="spread">
            <strong>{r.question}</strong>
            <span className="badge">{r.rubricType}</span>
          </header>
          <small className="muted">{new Date(r.createdAt).toLocaleString()}</small>
          <h3>Answer</h3>
          <pre className="answer">{r.answer}</pre>
          <h3>Feedback</h3>
          <pre>{r.feedback}</pre>
        </article>
      ))}
    </section>
  );
}
