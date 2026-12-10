// Bonus: two interview rubrics with clearly different criteria.
export const RUBRICS = {
  conceptual: {
    label: "Conceptual interview",
    criteria: [
      "Correctness - are the stated facts and definitions technically accurate?",
      "Key concepts - which essential ideas for this question are present and which are missing?",
      "Reasoning - does the candidate explain why/how, not just what (cause, mechanism, trade-off)?",
      "Example - is there a correct, relevant example or use case that shows understanding?",
    ],
  },
  coding: {
    label: "Coding interview",
    criteria: [
      "Correctness of logic - would the described or written code produce the right result?",
      "Edge cases - empty input, invalid input, boundaries, async/error paths.",
      "Complexity - is time/space complexity stated or reasonable for the problem?",
      "Code quality - naming, structure, readability, idiomatic use of the language.",
    ],
  },
};

export const RUBRIC_TYPES = Object.keys(RUBRICS);
