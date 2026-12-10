import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

// Preview -> (edit) -> Confirm flow. Preview and Regenerate never save;
// only Confirm creates a StudyPlan.
export default function AiPlanPanel({ goals, onSaved }) {
  const [goalId, setGoalId] = useState(""),
    [preview, setPreview] = useState(null),
    [draft, setDraft] = useState(""),
    [status, setStatus] = useState("idle"), // idle | previewing | confirming
    [error, setError] = useState(""),
    [saved, setSaved] = useState("");

  // A preview belongs to one goal; drop it when the selection changes.
  useEffect(() => {
    setPreview(null);
    setDraft("");
    setError("");
    setSaved("");
  }, [goalId]);

  const goal = goals.find((g) => g._id === goalId);
  const stale = preview && goal && goal.updatedAt !== preview.goalVersion;
  const busy = status !== "idle";

  async function generate() {
    setStatus("previewing");
    setError("");
    setSaved("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setDraft(data.generatedPlan);
    } catch (e) {
      setError(e.message);
    } finally {
      setStatus("idle");
    }
  }

  async function confirmPlan() {
    setStatus("confirming");
    setError("");
    try {
      await api("/plans/confirm", "POST", {
        goalId,
        goalVersion: preview.goalVersion,
        generatedPlan: draft,
        previewId: preview.previewId,
      });
      setPreview(null);
      setDraft("");
      setSaved("Plan saved.");
      await onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setStatus("idle");
    }
  }

  return (
    <section className="panel">
      <h2>Generate a plan with AI</h2>
      <label>
        Study goal
        <select value={goalId} disabled={busy} onChange={(e) => setGoalId(e.target.value)}>
          <option value="">Select a goal</option>
          {goals.map((g) => (
            <option key={g._id} value={g._id}>
              {g.subject} (due {g.deadline.slice(0, 10)})
            </option>
          ))}
        </select>
      </label>
      <div className="actions">
        <button type="button" disabled={!goalId || busy} onClick={generate}>
          {status === "previewing" ? "Generating…" : preview ? "Regenerate" : "Preview plan"}
        </button>
        {preview && (
          <button
            type="button"
            disabled={busy || stale || !draft.trim()}
            onClick={confirmPlan}
          >
            {status === "confirming" ? "Saving…" : "Confirm and save"}
          </button>
        )}
      </div>
      {status === "previewing" && <p role="status">Asking the AI planner… nothing is saved yet.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status">{saved}</p>}
      {stale && (
        <p role="alert" className="error">
          This goal changed after the preview. Regenerate before saving.
        </p>
      )}
      {preview && (
        <>
          <p>
            Preview (not saved): {preview.days} day(s), {preview.availableHours} hours total.
            You can edit the text before confirming.
          </p>
          <textarea
            rows={16}
            value={draft}
            maxLength={50000}
            onChange={(e) => setDraft(e.target.value)}
          />
        </>
      )}
    </section>
  );
}
