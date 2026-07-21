"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function NewsPage() {
  const [newspapers, setNewspapers] = useState<any[]>([]);
  const [activePaperId, setActivePaperId] = useState<string>("");
  const [paperName, setPaperName] = useState("");
  const [artTitle, setArtTitle] = useState("");
  const [artContent, setArtContent] = useState("");
  const [isFake, setIsFake] = useState(false);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  const fetchNewspapers = async () => {
    try {
      const res = await fetch("/api/newspapers");
      if (res.ok) {
        const data = await res.json();
        setNewspapers(data);
        if (data.length > 0 && !activePaperId) {
          setActivePaperId(data[0].id);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchNewspapers();
    const interval = setInterval(fetchNewspapers, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCreatePaper = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setLoading(true);
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE", name: paperName })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Видавництво успішно створено!");
        setPaperName("");
        fetchNewspapers();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка створення");
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (newspaperId: string) => {
    if (!artTitle || !artContent) return alert("Заповніть заголовок та текст!");
    setLoading(true);
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PUBLISH", newspaperId, title: artTitle, content: artContent, isFake })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Статтю опубліковано!");
        setArtTitle("");
        setArtContent("");
        fetchNewspapers();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка публікації");
    } finally {
      setLoading(false);
    }
  };

  const handleReport = async (articleId: string) => {
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REPORT", articleId })
      });
      const data = await res.json();
      alert(data.message);
      fetchNewspapers();
    } catch (e) {}
  };

  const handlePayFine = async (newspaperId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PAY_FINE", newspaperId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchNewspapers();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка відкупу");
    } finally {
      setLoading(false);
    }
  };

  const selectedPaper = newspapers.find(p => p.id === activePaperId);

  return (
    <div className="container">
      <h2>📰 Преса та Фінансові Видавництва</h2>
      <p style={{ color: "var(--text-muted)" }}>Офіційні урядові аналітичні газети, жовта преса з чутками та приватні видавництва гравців.</p>

      {/* Список Газет */}
      <div style={{ display: "flex", gap: "1rem", overflowX: "auto", marginTop: "1.5rem", paddingBottom: "0.5rem" }}>
        {newspapers.map(paper => (
          <button
            key={paper.id}
            className={`btn ${activePaperId === paper.id ? '' : 'btn-secondary'}`}
            onClick={() => setActivePaperId(paper.id)}
            style={{
              whiteSpace: "nowrap",
              border: paper.isClosed ? "1px solid var(--rarity-boss)" : paper.isOfficial ? "2px solid var(--primary)" : undefined
            }}
          >
            {paper.isOfficial ? "🏛️ " : "🗞️ "}
            {paper.name} {paper.isClosed ? "[ЗАКРИТО]" : ""}
          </button>
        ))}
      </div>

      {/* Вибрана Газета */}
      {selectedPaper && (
        <div style={{ marginTop: "2rem" }}>
          <div className="glass-panel" style={{ padding: "2rem", border: selectedPaper.isClosed ? "2px solid var(--rarity-boss)" : undefined }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ color: selectedPaper.isOfficial ? "var(--primary)" : "inherit" }}>
                  {selectedPaper.name}
                </h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  {selectedPaper.isOfficial ? "Офіційне Урядове Видавництво (0% фейків)" : `Власник: 👤 ${selectedPaper.owner?.username || "Приватне"}`}
                </p>
              </div>

              {selectedPaper.isClosed && (
                <button className="btn" onClick={() => handlePayFine(selectedPaper.id)} disabled={loading}>
                  Сплатити штраф ЦБ (15,000 Dirt) & Розблокувати
                </button>
              )}
            </div>

            {/* Публікація статті (якщо це газета користувача) */}
            {session && selectedPaper.ownerId === (session.user as any).id && !selectedPaper.isClosed && (
              <div style={{ marginTop: "1.5rem", padding: "1rem", background: "rgba(0,0,0,0.03)", borderRadius: "8px" }}>
                <h4>✍️ Опублікувати нову статтю</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", marginTop: "0.8rem" }}>
                  <input
                    type="text"
                    placeholder="Заголовок статті"
                    value={artTitle}
                    onChange={(e) => setArtTitle(e.target.value)}
                  />
                  <textarea
                    placeholder="Зміст статті (аналітика, чутки чи новинний огляд)..."
                    value={artContent}
                    onChange={(e) => setArtContent(e.target.value)}
                    style={{
                      width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)",
                      minHeight: "80px", fontFamily: "inherit"
                    }}
                  />
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={isFake}
                      onChange={(e) => setIsFake(e.target.checked)}
                      style={{ width: "auto" }}
                    />
                    Опублікувати як фейк/сенсаційні чутки (Шанс скарги від гравців)
                  </label>
                  <button className="btn" onClick={() => handlePublish(selectedPaper.id)} disabled={loading}>
                    Опублікувати Статтю
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Статті Газети */}
          <h3 style={{ marginTop: "2rem" }}>Випуск новин та Аналітики ({selectedPaper.articles.length})</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
            {selectedPaper.articles.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>У цій газеті ще немає статей.</p>
            ) : (
              selectedPaper.articles.map((art: any) => (
                <div key={art.id} className="glass-panel" style={{ padding: "1.5rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: "bold" }}>
                      {art.category === "CB" ? "🏛️ ЦБ" : art.category === "ANALYSIS" ? "📊 ФІНАНСОВИЙ АНАЛІЗ" : "🗞️ НОВИНИ"}
                    </span>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {new Date(art.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <h3 style={{ margin: "0 0 0.5rem 0" }}>{art.title}</h3>
                  <p style={{ color: "var(--text-muted)", lineHeight: "1.6" }}>{art.content}</p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Скарг: {art.reportsCount}</span>
                    <button className="btn btn-secondary" onClick={() => handleReport(art.id)} style={{ padding: "4px 8px", fontSize: "0.8rem" }}>
                      🚨 Подати скаргу на фейк
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Заснувати власну газету */}
      <div className="glass-panel" style={{ padding: "2rem", marginTop: "3rem" }}>
        <h3>🗞️ Заснувати власне Видавництво (Газету)</h3>
        <p style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
          Вартість ліцензії видавця: <b>10,000 Dirt</b>. Ви зможете випускати власні аналітичні або жовті новини.
        </p>

        <div style={{ display: "flex", gap: "1rem", maxWidth: "500px" }}>
          <input
            type="text"
            placeholder="Назва вашої газети"
            value={paperName}
            onChange={(e) => setPaperName(e.target.value)}
          />
          <button className="btn" onClick={handleCreatePaper} disabled={loading} style={{ whiteSpace: "nowrap" }}>
            Заснувати Газету
          </button>
        </div>
      </div>
    </div>
  );
}
