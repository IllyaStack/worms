"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";

interface TradeMessage {
  id: string;
  senderId: string;
  sender: { id: string; username: string };
  text: string;
  createdAt: string;
}

export default function TradeChatBox({ tradeOfferId, offerStatus }: { tradeOfferId: string; offerStatus: string }) {
  const [messages, setMessages] = useState<TradeMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUserId = (session?.user as any)?.id;

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/trade/chat?tradeOfferId=${tradeOfferId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [tradeOfferId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/trade/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeOfferId, text })
      });
      const data = await res.json();
      if (res.ok) {
        setText("");
        fetchMessages();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка відправки");
    } finally {
      setLoading(false);
    }
  };

  const isPending = offerStatus === "PENDING";

  return (
    <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border)", paddingTop: "1rem" }}>
      <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "var(--primary)" }}>
        💬 Приватний Обговорення Трейду ({messages.length})
      </h4>

      {/* Вікно повідомлень */}
      <div style={{
        maxHeight: "180px",
        overflowY: "auto",
        background: "rgba(0,0,0,0.03)",
        borderRadius: "8px",
        padding: "0.8rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem"
      }}>
        {messages.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", margin: 0, textAlign: "center" }}>
            Повідомлень ще немає. Обговоріть деталі обміну!
          </p>
        ) : (
          messages.map(m => {
            const isMe = m.senderId === currentUserId;
            return (
              <div key={m.id} style={{
                alignSelf: isMe ? "flex-end" : "flex-start",
                maxWidth: "80%",
                background: isMe ? "rgba(0, 112, 255, 0.12)" : "rgba(255, 255, 255, 0.9)",
                border: `1px solid ${isMe ? "var(--primary)" : "var(--border)"}`,
                borderRadius: "8px",
                padding: "6px 10px",
                fontSize: "0.8rem"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "2px" }}>
                  <b style={{ color: isMe ? "var(--primary)" : "inherit" }}>{isMe ? "Ви" : m.sender.username}</b>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.7rem" }}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p style={{ margin: 0, wordBreak: "break-word" }}>{m.text}</p>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Ввід або блокний статус */}
      {isPending ? (
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
          <input
            type="text"
            placeholder="Напишіть повідомлення партнеру по трейду..."
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSend()}
            style={{ flex: 1, padding: "6px 10px", fontSize: "0.8rem" }}
          />
          <button className="btn" onClick={handleSend} disabled={loading} style={{ padding: "6px 12px", fontSize: "0.8rem", whiteSpace: "nowrap" }}>
            Надіслати
          </button>
        </div>
      ) : (
        <div style={{
          marginTop: "0.5rem",
          padding: "6px 10px",
          borderRadius: "6px",
          background: "rgba(0,0,0,0.05)",
          color: "var(--text-muted)",
          fontSize: "0.75rem",
          textAlign: "center"
        }}>
          🔒 Чат заблоковано (Статус: <b>{offerStatus}</b>). Історія збережена.
        </div>
      )}
    </div>
  );
}
