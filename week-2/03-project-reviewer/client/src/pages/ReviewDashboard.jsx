import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

function ReviewCard({ review, onApproved }) {
  const [text, setText] = useState(review.finalFeedback || review.draftFeedback);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function approve() {
    if (!window.confirm("Approve this feedback for release? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/reviews/${review._id}/approve`, "PATCH", { finalFeedback: text });
      await onApproved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const approved = review.status === "approved";
  return (
    <article className={`card ${approved ? "approved" : ""}`}>
      <header className="spread">
        <strong>{approved ? "Approved review" : "AI draft"}</strong>
        <span className={`badge ${review.status}`}>{review.status}</span>
      </header>
      <small className="muted">
        Draft generated {new Date(review.createdAt).toLocaleString()}
        {approved && ` - approved ${new Date(review.approvedAt || review.updatedAt).toLocaleString()}`}
      </small>
      <h3>AI draft (unchanged)</h3>
      <pre>{review.draftFeedback}</pre>
      {approved ? (
        <>
          <h3>Instructor-approved feedback</h3>
          <pre className="final">{review.finalFeedback}</pre>
        </>
      ) : (
        <>
          <label>
            Edit before approving
            <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} maxLength={10000} />
          </label>
          {error && <p className="error">{error}</p>}
          <button onClick={approve} disabled={busy || !text.trim()}>{busy ? "Approving..." : "Approve feedback"}</button>
        </>
      )}
    </article>
  );
}

export default function ReviewDashboard({ submissions, rubrics, selectedId, onSelect, onChanged }) {
  const [reviews, setReviews] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submission = submissions.find((s) => s._id === selectedId) || submissions[0];
  const rubric = rubrics.find((r) => r._id === (submission?.rubricId?._id || submission?.rubricId));

  async function loadReviews(id = submission?._id) {
    if (!id) return;
    setLoading(true);
    try {
      setReviews(await api(`/submissions/${id}/reviews`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setReviews([]);
    setError("");
    loadReviews();
  }, [submission?._id]);

  if (!submission) return <p className="muted">No submissions yet. Add a rubric and a submission first (or run npm run seed).</p>;

  async function generate() {
    setBusy(true);
    setError("");
    try {
      await api(`/submissions/${submission._id}/reviews`, "POST");
      await loadReviews();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function afterApprove() {
    await Promise.all([loadReviews(), onChanged()]);
  }

  return (
    <section>
      <h1>Review dashboard</h1>
      <label className="picker">
        Submission
        <select value={submission._id} onChange={(e) => onSelect(e.target.value)}>
          {submissions.map((s) => (
            <option key={s._id} value={s._id}>{s.projectName} ({s.status})</option>
          ))}
        </select>
      </label>

      <div className="two-col">
        <article className="card">
          <header className="spread">
            <h2>{submission.projectName}</h2>
            <span className={`badge ${submission.status}`}>{submission.status}</span>
          </header>
          <h3>Summary</h3>
          <pre>{submission.summary}</pre>
          <h3>Code excerpt</h3>
          {submission.codeExcerpt ? <pre className="code">{submission.codeExcerpt}</pre> : <p className="muted">None provided.</p>}
        </article>
        <article className="card">
          <h2>{rubric?.title || "Rubric"}</h2>
          <p className="muted">{rubric?.assignmentInstructions}</p>
          <ul>
            {rubric?.criteria.map((c) => (
              <li key={c.name}><strong>{c.name}</strong> - {c.description}</li>
            ))}
          </ul>
        </article>
      </div>

      <div className="row">
        <button onClick={generate} disabled={busy}>
          {busy ? "Generating draft..." : reviews.length ? "Generate another draft" : "Generate AI draft"}
        </button>
        <small className="muted">Drafts are never released automatically. Approving is a separate instructor action.</small>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {loading && <p className="muted">Loading reviews...</p>}
      {!loading && reviews.length === 0 && <p className="muted">No reviews for this submission yet.</p>}
      {reviews.map((r) => (
        <ReviewCard key={r._id + r.status} review={r} onApproved={afterApprove} />
      ))}
    </section>
  );
}
