// Pure calendar helpers. No Mongo, no Gemini, so they can be unit tested alone.
export const MAX_PLAN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

// Milliseconds at 00:00 UTC of the calendar day that contains `value`.
export function utcDayStart(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new TypeError("Invalid date");
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

// Number of UTC calendar days from `now` to `deadline`, counting both ends.
// Deadline today -> 1, tomorrow -> 2, yesterday -> 0.
export function inclusiveUtcDays(deadline, now = new Date()) {
  return Math.round((utcDayStart(deadline) - utcDayStart(now)) / DAY_MS) + 1;
}

// Returns { ok: true, days } or { ok: false, days, error } for the AI planner window.
export function checkPlanWindow(deadline, now = new Date()) {
  const days = inclusiveUtcDays(deadline, now);
  if (days < 1) {
    return { ok: false, days, error: "The goal deadline has already passed" };
  }
  if (days > MAX_PLAN_DAYS) {
    return {
      ok: false,
      days,
      error: `AI plans support at most ${MAX_PLAN_DAYS} days; this goal needs ${days}`,
    };
  }
  return { ok: true, days };
}

// Total study budget, rounded to 2 decimals to avoid float noise (e.g. 7.5).
export function availableHours(days, hoursPerDay) {
  return Math.round(days * hoursPerDay * 100) / 100;
}

// Date at 00:00 UTC `n` calendar days after `now`.
export function addUtcDays(now, n) {
  return new Date(utcDayStart(now) + n * DAY_MS);
}

export function toIsoDate(value) {
  return new Date(utcDayStart(value)).toISOString().slice(0, 10);
}
