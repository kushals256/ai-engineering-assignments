// A stub LLM that records every message list it receives.
export function recordingLlm(replyFn = (msgs) => `reply to: ${msgs.at(-1).content}`) {
  const calls = [];
  return {
    calls,
    fail: false,
    async invoke(messages) {
      calls.push(messages.map((m) => ({ ...m })));
      if (this.fail) throw new Error("provider down");
      return { text: replyFn(messages) };
    },
  };
}

export async function start(app) {
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  return { post: (p, b) => call("POST", p, b), del: (p) => call("DELETE", p), get: (p) => call("GET", p), close: () => new Promise((r) => { server.close(r); server.closeAllConnections(); }) };
}
