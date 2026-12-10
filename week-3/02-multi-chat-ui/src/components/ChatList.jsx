import React from "react";

export default function ChatList({ state, pending, mode, onNew, onSelect }) {
  return (
    <aside className="sidebar">
      <div className="brand">CodeTutor</div>
      <button type="button" onClick={onNew} disabled={pending}>+ New Chat</button>
      <nav aria-label="Chats">
        {state.order.map((id) => {
          const chat = state.chats[id];
          return (
            <button
              key={id}
              type="button"
              className={`chat-item${id === state.activeId ? " active" : ""}`}
              onClick={() => onSelect(id)}
              disabled={pending && id !== state.activeId}
              title={id}
            >
              <span>{chat.title}</span>
              {state.pendingId === id && <small> sending...</small>}
            </button>
          );
        })}
      </nav>
      <p className="mode">
        {mode === "persistent"
          ? "Saved in MongoDB: chats reopen after refresh."
          : mode === "memory"
            ? "Not saved: this list lives only in this tab and disappears on refresh. The server keeps history in RAM until it restarts."
            : "Checking backend..."}
      </p>
      {pending && <p className="hint">Switching is disabled while a reply is pending.</p>}
    </aside>
  );
}
