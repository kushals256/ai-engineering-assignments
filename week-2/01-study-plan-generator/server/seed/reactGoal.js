import { addUtcDays } from "../utils/dates.js";

// Synthetic starter goal from the assignment: deadline is 4 calendar days
// after today (UTC), so today + deadline inclusive = 5 days, 7.5 hours.
export function reactGoalData(now = new Date()) {
  return {
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline: addUtcDays(now, 4),
    hoursPerDay: 1.5,
    proficiency: "Beginner",
  };
}
