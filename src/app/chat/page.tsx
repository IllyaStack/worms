"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function ChatPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [type, setType] = useState<"GLOBAL" | "COALITION">("GLOBAL");
  const { data: session } = useSession();

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/chat?type=${type}`);
      if (res.ok) setMessages(await res.json());
    } catch (e) {}
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [type]);

  const handleSend = async () => {
    if (!text.trim()) return;
    if (!session) return alert("Спочатку увійдіть у систему!");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, type })
      });
      if (res.ok) {
        setText("");
        fetchMessages();
      }
    } catch (e) {}
  };

  return (
    <div className="container" style={{ maxWidth: "800px" }}>
      <h2>💬 Загальний та Коаліційний Чат Гравців</h2>
      <p style={{ color: "var(--text-muted)" }}>Спілкуйтеся з іншими хробаковими магнатами, обговорюйте угоди та тактики.</p>

      {/* Переключатель каналів */}
      <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
        <button
          className={`btn ${type === "GLOBAL" ? "" : "btn-secondary"}`}
          onClick={() => setType("GLOBAL")}
        >
          🌐 Загальний Чат
        </button>
        <button
          className={`btn ${type === "COALITION" ? "" : "btn-secondary"}`}
          onClick={() => setType("COALITION")}
        >
          🛡️ Чат Коаліції
        </button>
      </div>

      {/* Вікно повідомлень */}
      <div
        className="glass-panel"
        style={{
          marginTop: "1.5rem",
          height: "450px",
          padding: "1.5rem",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "1rem"
        }}
      >
        {messages.length === 0 ? (
          <p style={{ color: "var(--text-muted)", textAlign: "center", margin: "auto" }}>
            У цьому чаті ще немає повідомлень. Напишіть щось першим!
          </p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} style={{ background: "rgba(0,0,0,0.03)", padding: "10px 14px", borderRadius: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span style={{ fontWeight: "bold", color: "var(--primary)" }}>👤 {msg.sender.username}</span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  {new Date(msg.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p style={{ margin: 0, wordBreak: "break-word" }}>{msg.text}</p>
            </div>
          ))
        )}
      </div>

      {/* Форма відправки */}
      <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
        <input
          type="text"
          placeholder="Введіть ваше повідомлення..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button className="btn" onClick={handleSend}>
          Надіслати
        </button>
      </div>
    </div>
  );
}
