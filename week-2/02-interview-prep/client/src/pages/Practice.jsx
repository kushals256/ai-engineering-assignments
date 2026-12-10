import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function Practice({ profile }) {
  const [count, setCount] = useState(5);
  const [sets, setSets] = useState([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [rubricType, setRubricType] = useState("conceptual");
  const [review, setReview] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setSets([]);
    setReview(null);
    if (!profile) return;
    api(`/profiles/${profile._id}/practice-sets`).then(setSets).catch((e) => setError(e.message));
  }, [profile?._id]);

  if (!profile) return <p className="muted">Create or select a profile first.</p>;

  async function generate(e) {
    e.preventDefault();
    setBusy("generate");
    setError("");
    try {
      const set = await api("/practice/generate", "POST", { profileId: profile._id, questionCount: Number(count) });
      setSets([set, ...sets]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function submitAnswer(e) {
    e.preventDefault();
    setBusy("review");
    setError("");
    setReview(null);
    try {
      setReview(await api("/practice/review", "POST", { profileId: profile._id, question, answer, rubricType }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  const latest = sets[0];
  const questionLines = latest ? latest.questionsText.split("\n").filter((l) => /^\s*\d+[.)]/.test(l)) : [];

  return (
    <section>
      <h1>Practice</h1>
      {error && <p role="alert" className="error">{error}</p>}

      <form className="card row" onSubmit={generate}>
        <label>
          Number of questions (1-10)
          <input type="number" min="1" max="10" step="1" value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
        <button disabled={!!busy}>{busy === "generate" ? "Generating..." : "Generate questions"}</button>
      </form>

      {latest && (
        <div className="card">
          <h2>Latest question set</h2>
          <small className="muted">{new Date(latest.createdAt).toLocaleString()}</small>
          <pre>{latest.questionsText}</pre>
          {questionLines.length > 0 && <p className="muted">Click a question to answer it:</p>}
          <div className="chips">
            {questionLines.map((q) => (
              <button key={q} type="button" className="chip" onClick={() => setQuestion(q.replace(/^\s*\d+[.)]\s*/, ""))}>
                {q.length > 70 ? q.slice(0, 70) + "..." : q}
              </button>
            ))}
          </div>
        </div>
      )}

      <form className="card" onSubmit={submitAnswer}>
        <h2>Answer a question</h2>
        <label>
          Question
          <textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} required />
        </label>
        <label>
          Rubric
          <select value={rubricType} onChange={(e) => setRubricType(e.target.value)}>
            <option value="conceptual">Conceptual interview</option>
            <option value="coding">Coding interview</option>
          </select>
        </label>
        <label>
          Your answer
          <textarea rows={7} value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={5000} required />
        </label>
        <small className="muted">{answer.length}/5000</small>
        <button disabled={!!busy}>{busy === "review" ? "Evaluating..." : "Get feedback"}</button>
      </form>

      {review && (
        <div className="card feedback">
          <h2>Feedback ({review.rubricType})</h2>
          <pre>{review.feedback}</pre>
          <small className="muted">Saved. It will also appear under History.</small>
        </div>
      )}

      {sets.length > 1 && (
        <details className="card">
          <summary>Earlier question sets ({sets.length - 1})</summary>
          {sets.slice(1).map((s) => (
            <div key={s._id}>
              <small className="muted">{new Date(s.createdAt).toLocaleString()}</small>
              <pre>{s.questionsText}</pre>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
