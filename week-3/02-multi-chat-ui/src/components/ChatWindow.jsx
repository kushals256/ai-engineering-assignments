import React from "react";

export default function ChatWindow({ chat, pending, busy, prompt, setPrompt, onSend, onDelete }) {
  return (
    <main className="chat">
      <header>
        <div>
          <h1>{chat.title}</h1>
          <code className="conv-id">Conversation ID: {chat.id}</code>
        </div>
        <div className="actions">
          <button type="button" className="secondary" disabled={busy} onClick={() => onDelete(chat.id, false)}>
            Remove from list
          </button>
          <button type="button" className="danger" disabled={busy} onClick={() => onDelete(chat.id, true)}>
            Delete server history too
          </button>
        </div>
      </header>

      <section className="messages" aria-live="polite">
        {!chat.loaded && <p className="empty">Loading saved messages...</p>}
        {chat.loaded && !chat.messages.length && <p className="empty">Ask a coding question to start this chat.</p>}
        {chat.messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}${m.failed ? " failed" : ""}`}>
            <strong>{m.role === "user" ? "You" : "Tutor"}</strong>
            <p>{m.content}</p>
            {m.failed && <small>Not answered. This message was not saved to the conversation history.</small>}
          </div>
        ))}
        {pending && <div className="bubble assistant typing">Tutor is thinking...</div>}
      </section>

      {chat.error && <p role="alert" className="error">{chat.error}</p>}

      <form onSubmit={onSend}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask about closures, React hooks, interview prep..."
          maxLength={4000}
          disabled={busy}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) onSend(e);
          }}
        />
        <button disabled={busy || !prompt.trim()}>{pending ? "Sending..." : "Send"}</button>
      </form>
    </main>
  );
}
