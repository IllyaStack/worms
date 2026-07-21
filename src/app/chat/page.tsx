"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";

export default function ChatPage() {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [type, setType] = useState<"GLOBAL" | "COALITION">("GLOBAL");
  const { data: session } = useSession();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/chat?type=${type}`);
      if (res.ok) {
        const msgs = await res.json();
        setMessages(msgs);
        if (msgs.length > 0) {
          localStorage.setItem("lastReadChatMsgId", msgs[msgs.length - 1].id);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [type]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) return alert("Файл занадто великий! Максимум 3 MB.");
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf("image") !== -1) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (!blob) continue;
        if (blob.size > 3 * 1024 * 1024) return alert("Скріншот занадто великий! Максимум 3 MB.");
        const reader = new FileReader();
        reader.onloadend = () => {
          setImageUrl(reader.result as string);
        };
        reader.readAsDataURL(blob);
        break;
      }
    }
  };

  const handleSend = async () => {
    if (!text.trim() && !imageUrl) return;
    if (!session) return alert("Спочатку увійдіть у систему!");

    let fullText = text.trim();
    if (imageUrl) {
      fullText = fullText ? `${fullText}\n[IMG]${imageUrl}[/IMG]` : `[IMG]${imageUrl}[/IMG]`;
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fullText, type })
      });
      if (res.ok) {
        setText("");
        setImageUrl("");
        fetchMessages();
      }
    } catch (e) {}
  };

  const renderMessageContent = (content: string) => {
    const imgRegex = /\[IMG\](.*?)\[\/IMG\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = imgRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: "text", val: content.substring(lastIndex, match.index) });
      }
      parts.push({ type: "image", val: match[1] });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push({ type: "text", val: content.substring(lastIndex) });
    }

    if (parts.length === 0) return <p style={{ margin: 0 }}>{content}</p>;

    return (
      <div>
        {parts.map((p, idx) => (
          p.type === "text" ? (
            <p key={idx} style={{ margin: "2px 0", wordBreak: "break-word" }}>{p.val}</p>
          ) : (
            <div key={idx} style={{ marginTop: "6px" }}>
              <img
                src={p.val}
                alt="Скріншот"
                style={{ maxWidth: "100%", maxHeight: "300px", borderRadius: "10px", border: "1px solid var(--border)" }}
              />
            </div>
          )
        ))}
      </div>
    );
  };

  return (
    <div className="container" style={{ maxWidth: "850px", width: "100%", padding: "1rem" }} onPaste={handlePaste}>
      <h2>💬 Чат Гравців з Підтримкою Скріншотів</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
        Обговорюйте угоди, показуйте скріншоти свої черв'яків та тактики! <b>Вставка з буферу обміну (Ctrl+V) працює.</b>
      </p>

      {/* Переключатель каналів */}
      <div style={{ display: "flex", gap: "0.8rem", marginTop: "1.5rem" }}>
        <button
          className={`btn ${type === "GLOBAL" ? "" : "btn-secondary"}`}
          onClick={() => setType("GLOBAL")}
          style={{ padding: "8px 16px", fontSize: "0.85rem" }}
        >
          🌐 Загальний Чат
        </button>
        <button
          className={`btn ${type === "COALITION" ? "" : "btn-secondary"}`}
          onClick={() => setType("COALITION")}
          style={{ padding: "8px 16px", fontSize: "0.85rem" }}
        >
          🛡️ Чат Коаліції
        </button>
      </div>

      {/* Вікно повідомлень з авто-скролом */}
      <div
        className="glass-panel"
        style={{
          marginTop: "1.5rem",
          height: "450px",
          padding: "1.2rem",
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
              {renderMessageContent(msg.text)}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Прев'ю скріншоту перед відправкою */}
      {imageUrl && (
        <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "1rem" }}>
          <img src={imageUrl} alt="Прев'ю" style={{ width: "80px", height: "80px", borderRadius: "8px", objectFit: "cover" }} />
          <span style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: "bold" }}>📷 Скріншот прикріплено!</span>
          <button className="btn btn-secondary" style={{ padding: "4px 8px", fontSize: "0.8rem" }} onClick={() => setImageUrl("")}>❌ Видалити</button>
        </div>
      )}

      {/* Форма відправки */}
      <div style={{ display: "flex", gap: "0.8rem", marginTop: "1rem", alignItems: "center", flexWrap: "wrap" }}>
        <label className="btn btn-secondary" style={{ cursor: "pointer", whiteSpace: "nowrap", padding: "10px 14px", fontSize: "0.85rem" }}>
          📷 Обрати Файл
          <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
        </label>
        
        <input
          type="text"
          placeholder="Введіть текст або вставте скріншот з буферу (Ctrl+V)..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          onPaste={handlePaste}
          style={{ flex: 1, minWidth: "200px" }}
        />
        
        <button className="btn" onClick={handleSend} style={{ whiteSpace: "nowrap" }}>
          Надіслати
        </button>
      </div>
      <p style={{ margin: "6px 0 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
        💡 Підказка: Ви можете скопіювати будь-який скріншот і натиснути Ctrl+V у полі вводу.
      </p>
    </div>
  );
}
