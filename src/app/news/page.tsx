"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import WormLoader from "@/components/WormLoader";

export default function NewsPage() {
  const [newspapers, setNewspapers] = useState<any[]>([]);
  const [activePaperId, setActivePaperId] = useState<string>("");
  const activePaperIdRef = useRef<string>("");
  
  const [paperName, setPaperName] = useState("");
  const [artTitle, setArtTitle] = useState("");
  const [artContent, setArtContent] = useState("");
  const [isFake, setIsFake] = useState(false);
  const [loading, setLoading] = useState(false);

  // Пагінація статей
  const [currentPage, setCurrentPage] = useState(1);
  const articlesPerPage = 4;

  const { data: session } = useSession();

  const fetchNewspapers = async () => {
    try {
      const res = await fetch("/api/newspapers");
      if (res.ok) {
        const data = await res.json();
        setNewspapers(data);
        if (data.length > 0 && !activePaperIdRef.current) {
          activePaperIdRef.current = data[0].id;
          setActivePaperId(data[0].id);
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchNewspapers();
    const interval = setInterval(fetchNewspapers, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectPaper = (id: string) => {
    activePaperIdRef.current = id;
    setActivePaperId(id);
    setCurrentPage(1);
  };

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

  const selectedPaper = newspapers.find(p => p.id === activePaperId) || newspapers[0];
  const articlesList = selectedPaper?.articles || [];
  const totalPages = Math.ceil(articlesList.length / articlesPerPage) || 1;
  const paginatedArticles = articlesList.slice((currentPage - 1) * articlesPerPage, currentPage * articlesPerPage);

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1000px", margin: "0 auto", padding: "1rem" }}>
      <h2>📰 Преса та Фінансові Видавництва</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
        Офіційні урядові аналітичні газети, жовта преса з чутками та приватні видавництва гравців.
      </p>

      {/* Список Газет (Таби) */}
      <div style={{
        display: "flex", gap: "0.5rem", overflowX: "auto", marginTop: "1.5rem", paddingBottom: "0.5rem",
        WebkitOverflowScrolling: "touch"
      }}>
        {newspapers.map(paper => (
          <button
            key={paper.id}
            className={`btn ${selectedPaper?.id === paper.id ? '' : 'btn-secondary'}`}
            onClick={() => handleSelectPaper(paper.id)}
            style={{
              whiteSpace: "nowrap",
              fontSize: "0.85rem",
              padding: "8px 14px",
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
        <div style={{ marginTop: "1.5rem" }}>
          <div className="glass-panel" style={{ padding: "1.5rem", border: selectedPaper.isClosed ? "2px solid var(--rarity-boss)" : undefined }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <h2 style={{ color: selectedPaper.isOfficial ? "var(--primary)" : "inherit", margin: 0, fontSize: "1.4rem" }}>
                  {selectedPaper.name}
                </h2>
                <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: "4px 0 0" }}>
                  {selectedPaper.isOfficial ? "Офіційне Урядове Видавництво" : `Власник: 👤 ${selectedPaper.owner?.username || "Приватне"}`}
                </p>
              </div>

              {selectedPaper.isClosed && (
                <button className="btn" onClick={() => handlePayFine(selectedPaper.id)} disabled={loading} style={{ fontSize: "0.85rem" }}>
                  Сплатити штраф ЦБ (15,000 Dirt) & Розблокувати
                </button>
              )}
            </div>

            {/* Публікація статті (якщо це газета користувача) */}
            {session && selectedPaper.ownerId === (session.user as any).id && !selectedPaper.isClosed && (
              <div style={{ marginTop: "1.5rem", padding: "1rem", background: "rgba(0,0,0,0.03)", borderRadius: "8px" }}>
                <h4 style={{ margin: "0 0 0.8rem" }}>✍️ Опублікувати нову статтю</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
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
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer" }}>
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

          {/* Статті Газети з Пагінацією */}
          <h3 style={{ marginTop: "1.5rem", fontSize: "1.2rem" }}>Випуск новин ({articlesList.length})</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
            {articlesList.length === 0 ? (
              <p style={{ color: "var(--text-muted)" }}>У цій газеті ще немає статей. Очікуйте нових випусків!</p>
            ) : (
              paginatedArticles.map((art: any) => (
                <div key={art.id} className="glass-panel" style={{ padding: "1.2rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: "bold" }}>
                      {art.category === "CB" ? "🏛️ ЦБ" : art.category === "ANALYSIS" ? "📊 ФІНАНСОВИЙ АНАЛІЗ" : "🗞️ НОВИНИ"}
                    </span>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {new Date(art.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <h3 style={{ margin: "0 0 0.5rem 0", fontSize: "1.1rem" }}>{art.title}</h3>
                  <p style={{ color: "var(--text-muted)", lineHeight: "1.6", fontSize: "0.9rem" }}>{art.content}</p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Скарг: {art.reportsCount}</span>
                    <button className="btn btn-secondary" onClick={() => handleReport(art.id)} style={{ padding: "4px 10px", fontSize: "0.8rem" }}>
                      🚨 Подати скаргу
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Пагінація Газет */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                style={{ padding: "6px 12px", fontSize: "0.85rem" }}
              >
                ◀ Попередня
              </button>
              
              <span style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--primary)' }}>
                {currentPage} / {totalPages}
              </span>

              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                style={{ padding: "6px 12px", fontSize: "0.85rem" }}
              >
                Наступна ▶
              </button>
            </div>
          )}
        </div>
      )}

      {/* Заснувати власну газету */}
      <div className="glass-panel" style={{ padding: "1.5rem", marginTop: "2.5rem" }}>
        <h3 style={{ margin: "0 0 0.5rem" }}>🗞️ Заснувати власне Видавництво (Газету)</h3>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>
          Вартість ліцензії видавця: <b>10,000 Dirt</b>.
        </p>

        <div style={{ display: "flex", gap: "0.8rem", maxWidth: "500px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Назва вашої газети"
            value={paperName}
            onChange={(e) => setPaperName(e.target.value)}
            style={{ flex: 1, minWidth: "200px" }}
          />
          <button className="btn" onClick={handleCreatePaper} disabled={loading} style={{ whiteSpace: "nowrap" }}>
            Заснувати Газету
          </button>
        </div>
      </div>
    </div>
  );
}
