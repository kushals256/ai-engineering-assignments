import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addUtcDays,
  availableHours,
  checkPlanWindow,
  inclusiveUtcDays,
  MAX_PLAN_DAYS,
  toIsoDate,
} from "../utils/dates.js";

const now = new Date("2026-12-10T22:45:00Z"); // late in the UTC day on purpose

test("deadline 4 days after today gives 5 inclusive days and 7.5 hours at 1.5 h/day", () => {
  const deadline = addUtcDays(now, 4);
  assert.equal(toIsoDate(deadline), "2026-12-14");
  assert.equal(inclusiveUtcDays(deadline, now), 5);
  assert.equal(availableHours(5, 1.5), 7.5);
});

test("deadline today is a one-day plan regardless of time of day", () => {
  assert.equal(inclusiveUtcDays(new Date("2026-12-10T00:00:00Z"), now), 1);
  assert.equal(inclusiveUtcDays(new Date("2026-12-10T23:59:59Z"), now), 1);
  assert.deepEqual(checkPlanWindow("2026-12-10", now), { ok: true, days: 1 });
});

test("past deadline is rejected", () => {
  const r = checkPlanWindow("2026-12-09", now);
  assert.equal(r.ok, false);
  assert.equal(r.days, 0);
  assert.match(r.error, /passed/);
});

test("30 days is allowed, 31 is rejected", () => {
  assert.equal(checkPlanWindow(addUtcDays(now, MAX_PLAN_DAYS - 1), now).ok, true);
  const r = checkPlanWindow(addUtcDays(now, MAX_PLAN_DAYS), now);
  assert.equal(r.ok, false);
  assert.equal(r.days, 31);
});

test("crosses month and year boundaries", () => {
  assert.equal(inclusiveUtcDays("2027-01-02", now), 24);
  assert.equal(inclusiveUtcDays("2028-03-01", "2028-02-28"), 3); // leap year
});

test("availableHours avoids floating point noise", () => {
  assert.equal(availableHours(3, 0.1), 0.3);
});

test("invalid dates throw", () => {
  assert.throws(() => inclusiveUtcDays("not-a-date", now), TypeError);
});
