// Stage 2 (intermediate exercise only): ONE module-level array shared by every
// caller. It gives the model "memory", but every user and every chat writes to
// the same list, so chat B sees chat A's messages. Kept only to demonstrate
// the problem; the real endpoint uses the Map store in memory.service.js.
const sharedHistory = [];

export function getSharedHistory() {
  return sharedHistory.map((m) => ({ ...m }));
}

export function appendSharedTurn(userContent, assistantContent) {
  sharedHistory.push({ role: "user", content: userContent }, { role: "assistant", content: assistantContent });
}

export function resetSharedHistory() {
  sharedHistory.length = 0;
}
