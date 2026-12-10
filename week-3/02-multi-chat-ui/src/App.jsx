import React, { useEffect, useState } from "react";
import * as api from "./api.js";
import * as S from "./chatState.js";
import ChatList from "./components/ChatList.jsx";
import ChatWindow from "./components/ChatWindow.jsx";

const newId = () => crypto.randomUUID();

export default function App() {
  // Lazy initializer: the first chat's UUID is created once, not on every render
  // and not per request.
  const [state, setState] = useState(() => S.initialState(newId));
  const [prompt, setPrompt] = useState("");
  // "unknown" until checked; "persistent" when the backend has the history API.
  const [mode, setMode] = useState("unknown");

  const active = state.chats[state.activeId];
  const pending = state.pendingId !== null;

  // Bonus: if the MongoDB backend is running, reopen saved chats after refresh.
  useEffect(() => {
    api
      .listConversations()
      .then((list) => {
        setMode("persistent");
        setState((s) => S.mergeServerConversations(s, list));
      })
      .catch(() => setMode("memory"));
  }, []);

  // Load a saved conversation's messages the first time it is opened.
  useEffect(() => {
    if (!active || active.loaded) return;
    api
      .getMessages(active.id)
      .then((data) => setState((s) => S.setLoadedMessages(s, active.id, data.messages)))
      .catch((e) => setState((s) => S.failRequest(S.setLoadedMessages(s, active.id, []), active.id, e.message)));
  }, [active]);

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending) return;
    const originId = state.activeId; // captured before awaiting
    setPrompt("");
    setState((s) => S.startRequest(s, originId, text));
    try {
      const data = await api.sendChat(originId, text);
      if (data?.conversationId !== originId || typeof data.response !== "string") {
        throw new Error("Unexpected response from server");
      }
      setState((s) => S.finishRequest(s, originId, data.response));
    } catch (err) {
      setState((s) => S.failRequest(s, originId, err.message));
    }
  }

  function newChat() {
    if (pending) return;
    setState((s) => S.addChat(s, newId()));
    setPrompt("");
  }

  async function deleteChat(id, alsoServer) {
    if (pending) return;
    if (alsoServer) {
      try {
        await api.clearServerConversation(id);
      } catch (err) {
        setState((s) => S.failRequest(s, id, `Server history not cleared: ${err.message}`));
        return;
      }
    }
    setState((s) => S.removeChat(s, id, newId));
  }

  return (
    <div className="layout">
      <ChatList
        state={state}
        pending={pending}
        mode={mode}
        onNew={newChat}
        onSelect={(id) => setState((s) => S.selectChat(s, id))}
      />
      <ChatWindow
        chat={active}
        pending={state.pendingId === active.id}
        busy={pending}
        prompt={prompt}
        setPrompt={setPrompt}
        onSend={send}
        onDelete={deleteChat}
      />
    </div>
  );
}
