# Services
- `llm.service.js`: `createLlm()` builds the ChatGoogle client once (key + `GEMINI_MODEL` from env); `extractText()` turns an AIMessage into trimmed text.
- `planner.service.js`: `generateStudyPlan(llm, goal, schedule)` makes one model call and returns text. It never touches MongoDB.
- `memory.service.js`: in-memory chat history (unchanged, Week 3 topic).
