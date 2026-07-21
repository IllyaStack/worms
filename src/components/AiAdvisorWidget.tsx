"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
}

export default function AiAdvisorWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Вітаю! Я ваш **ШІ-Радник з Економіки та Військової Стратегії (Патч 2.0)**. Запитайте мене про монетарний стан, військові сектори на карті чи поради щодо розвитку!"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: Message = { id: Date.now().toString(), sender: "user", text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: textToSend })
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), sender: "ai", text: data.answer }]);
      } else {
        setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), sender: "ai", text: "⚠️ Помилка з'єднання з ШІ." }]);
      }
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), sender: "ai", text: "⚠️ Не вдалося отримати відповідь ШІ." }]);
    } finally {
      setLoading(false);
    }
  };

  const quickQuestions = [
    "💡 Порада для розвитку",
    "📈 Стан інфляції та курсів",
    "🪖 Як підготувати Армію?",
    "🗺️ Війни за Сектори"
  ];

  return (
    <div style={{ position: "fixed", bottom: "20px", right: "20px", zIndex: 9999 }}>
      {/* Кнопка відкриття чату ШІ */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            color: "#fff",
            border: "none",
            borderRadius: "30px",
            padding: "12px 20px",
            fontWeight: "bold",
            fontSize: "0.9rem",
            boxShadow: "0 8px 25px rgba(0, 112, 255, 0.4)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            transition: "transform 0.2s ease"
          }}
        >
          <span style={{ fontSize: "1.2rem" }}>🧠</span>
          ШІ-Радник (v2.0)
        </button>
      )}

      {/* Розгорнуте Вікно ШІ Чату */}
      {isOpen && (
        <div className="glass-panel" style={{
          width: "350px",
          maxWidth: "calc(100vw - 30px)",
          height: "480px",
          display: "flex",
          flexDirection: "column",
          borderRadius: "20px",
          boxShadow: "0 15px 35px rgba(0,0,0,0.3)",
          border: "2px solid var(--primary)",
          background: "rgba(15, 23, 42, 0.95)",
          color: "#fff",
          backdropFilter: "blur(20px)"
        }}>
          {/* Хедер віджета */}
          <div style={{
            padding: "12px 16px",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "rgba(0,112,255,0.15)",
            borderRadius: "18px 18px 0 0"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "1.2rem" }}>🧠</span>
              <div>
                <b style={{ fontSize: "0.95rem", color: "var(--primary)" }}>ШІ-Аналітик Світу</b>
                <div style={{ fontSize: "0.7rem", color: "#00ffaa" }}>● Онлайн (Патч 2.0)</div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: "none", border: "none", color: "#aaa", fontSize: "1.2rem", cursor: "pointer" }}
            >
              ✕
            </button>
          </div>

          {/* Історія Повідомлень */}
          <div style={{
            flex: 1,
            padding: "12px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            fontSize: "0.85rem"
          }}>
            {messages.map(m => (
              <div key={m.id} style={{
                alignSelf: m.sender === "user" ? "flex-end" : "flex-start",
                maxWidth: "88%",
                background: m.sender === "user" ? "var(--primary)" : "rgba(255,255,255,0.1)",
                color: "#fff",
                borderRadius: "12px",
                padding: "8px 12px",
                lineHeight: "1.5",
                whiteSpace: "pre-wrap",
                fontSize: "0.82rem"
              }}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: "flex-start", color: "var(--primary)", fontSize: "0.8rem", fontStyle: "italic" }}>
                🧠 ШІ обмислює макроекономіку...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Швидкі питання-чипси */}
          <div style={{ padding: "6px 12px", display: "flex", gap: "6px", overflowX: "auto", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            {quickQuestions.map(q => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  color: "#ddd",
                  borderRadius: "12px",
                  padding: "4px 8px",
                  fontSize: "0.72rem",
                  whiteSpace: "nowrap",
                  cursor: "pointer"
                }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Поле вводу */}
          <div style={{ padding: "10px 12px", display: "flex", gap: "6px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <input
              type="text"
              placeholder="Запитайте щось у ШІ..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSend()}
              style={{
                flex: 1,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "8px",
                color: "#fff",
                padding: "6px 10px",
                fontSize: "0.82rem"
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={loading}
              style={{
                background: "var(--primary)",
                border: "none",
                color: "#fff",
                borderRadius: "8px",
                padding: "6px 12px",
                fontSize: "0.8rem",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              Надіслати
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
