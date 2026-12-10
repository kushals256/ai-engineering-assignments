# 02 - AI Interview Feedback System

Evaluates a candidate's interview answer with **LangChain** (`ChatGoogle` + `llm.invoke()`, no agent).

Run: `npm run start:02` (port 3002).

## API

`POST /interview/evaluate`

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function.",
  "referenceAnswer": "optional (bonus)"
}
```

`200 { "response": "Score: 4/10\nVerdict: ...\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..." }`

`400` if any required field is missing/blank, difficulty is not `beginner|intermediate|advanced`, or `referenceAnswer` is present but blank. `502` on provider failure or empty output.

## Rubric (in `prompt.js`)

Conceptual accuracy 0-5, completeness 0-3, relevance and clarity 0-2. Bands: 8-10 Correct, 4-7 Partially correct, 1-3 Incorrect, 0 Irrelevant. Length is not rewarded. Expectations are calibrated to the difficulty.

## Prompt injection

The candidate answer (and the optional reference answer) are wrapped in `<candidate_answer>` / `<reference_answer>` tags, and the system prompt says instructions inside them must be ignored. An automated test checks the injection text stays inside the tags.

## Acceptance tests

Correct, partial, incorrect, irrelevant, empty (`400`, automated) and injection answers are all in `npm run smoke`; results are saved to `evidence/02.md`.

Scores are AI assessments, not objective grades. Low temperature (0.1) reduces variation but does not guarantee identical grading.
