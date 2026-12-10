import { messageText } from "./text.js";

// Stops at whitespace, quotes, brackets, backticks and the 【】 citation
// marks some models wrap around links.
const URL_PATTERN = /https?:\/\/[^\s"'<>)\]`【】]+/g;

// Query strings and #fragments (tracking/referral parameters) are ignored, so
// a cited link matches the retrieved page it points to.
function normalizeUrl(url) {
  return url.replace(/[.,;:!?*]+$/, "").replace(/[?#].*$/, "").replace(/\/$/, "");
}

export function extractUrls(text) {
  return [...new Set((text.match(URL_PATTERN) ?? []).map(normalizeUrl))];
}

// Reads the ToolMessages produced by a search tool and reports what was
// actually retrieved. Used to check the final answer against real evidence.
export function collectSearchEvidence(messages, toolNamePrefix = "tavily") {
  let calls = 0;
  let failures = 0;
  const urls = new Set();
  for (const m of messages) {
    const type = m.getType?.() ?? m._getType?.();
    if (type !== "tool" || !m.name?.startsWith(toolNamePrefix)) continue;
    calls += 1;
    const raw = messageText(m);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    const results = Array.isArray(parsed?.results) ? parsed.results : [];
    if (parsed?.error || m.status === "error" || (parsed && results.length === 0)) failures += 1;
    for (const r of results) if (r?.url) urls.add(normalizeUrl(r.url));
    if (!parsed) for (const u of extractUrls(raw)) urls.add(u);
  }
  return { calls, failures, urls };
}

// Adds deterministic disclosures to an agent answer:
// - when no search evidence was retrieved
// - when the answer cites links that search never returned
// requireSearch=false is for agents where search is optional (internal lookups).
export function annotateWithEvidence(text, evidence, { requireSearch = true } = {}) {
  const notes = [];
  if (requireSearch && evidence.urls.size === 0) {
    notes.push(
      evidence.calls === 0
        ? "Note: no web search was performed for this answer, so market claims are not backed by retrieved sources."
        : "Note: the web search failed or returned no results, so market claims are not backed by retrieved sources.",
    );
  }
  if (!requireSearch && evidence.calls > 0 && evidence.urls.size === 0) {
    notes.push("Note: the web search failed or returned no results, so no external prices are verified.");
  }
  const unverified = extractUrls(text).filter((u) => !evidence.urls.has(u));
  if (unverified.length) {
    notes.push(`Note: these links were not returned by the search tool and are unverified: ${unverified.join(", ")}`);
  }
  return notes.length ? `${text}\n\n${notes.join("\n")}` : text;
}
