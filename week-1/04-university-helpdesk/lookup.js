import { universityInformation, KNOWN_TOPICS } from "./data.js";

// Common wordings the model may send, mapped to the canonical topic.
const ALIASES = {
  exam: "examination", exams: "examination", examinations: "examination",
  fee: "fees", payment: "fees", tuition: "fees",
  assignment: "assignments", "late submission": "assignments", submissions: "assignments",
  scholarships: "scholarship", "merit scholarship": "scholarship",
  libraries: "library", "library hours": "library",
};

export function normalizeTopic(topic) {
  const t = String(topic).trim().toLowerCase().replace(/\s+/g, " ");
  return ALIASES[t] ?? t;
}

// Plain JavaScript lookup, testable without any AI.
export function getUniversityInformation(topic) {
  const key = normalizeTopic(topic);
  const match = universityInformation.find((i) => i.topic === key);
  if (!match) {
    return { found: false, topic: key, message: `No university information found for "${key}".`, availableTopics: KNOWN_TOPICS };
  }
  return { found: true, topic: match.topic, information: match.information };
}
