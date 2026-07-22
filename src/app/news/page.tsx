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
    const interval = setInterval(fetchNewspapers, 4000);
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
        body: JSON.stringify({
          action: "PUBLISH",
          newspaperId,
          title: artTitle,
          content: artContent,
          isFake
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Статтю відправлено до друку!");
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
    if (!session) return alert("Спочатку увійдіть у систему!");
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REPORT", articleId })
      });
      const data = await res.json();
      alert(data.message);
      fetchNewspapers();
    } catch (e) {
      alert("Помилка відправки скарги");
    }
  };

  const handlePayFine = async (newspaperId: string) => {
    if (!session) return alert("Увійдіть у систему!");
    setLoading(true);
    try {
      const res = await fetch("/api/newspapers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PAY_FINE", newspaperId })
      });
      const data = await res.json();
      alert(data.message);
      fetchNewspapers();
    } catch (e) {
      alert("Помилка оплати штрафу");
    } finally {
      setLoading(false);
    }
  };

  const getPaperTheme = (name: string) => {
    if (name.includes("Урядовий")) {
      return { color: "#ffd700", border: "#ffd700", bg: "rgba(255,215,0,0.15)", badgeBg: "#ffd700", badgeColor: "#000", tag: "🏛️ УРЯДОВЕ" };
    }
    if (name.includes("Загальний")) {
      return { color: "#00ffaa", border: "#00ffaa", bg: "rgba(0,255,170,0.15)", badgeBg: "#00ffaa", badgeColor: "#000", tag: "📰 ВСЕСВІТНЄ" };
    }
    if (name.includes("Поголос")) {
      return { color: "#ff9900", border: "#ff9900", bg: "rgba(255,153,0,0.15)", badgeBg: "#ff9900", badgeColor: "#000", tag: "🍺 ТАВЕРНА" };
    }
    if (name.includes("Тіньовий")) {
      return { color: "#d946ef", border: "#d946ef", bg: "rgba(217,70,239,0.15)", badgeBg: "#d946ef", badgeColor: "#fff", tag: "🕵️ ТІНЬОВЕ" };
    }
    if (name.includes("Жовта")) {
      return { color: "#ff0055", border: "#ff0055", bg: "rgba(255,0,85,0.15)", badgeBg: "#ff0055", badgeColor: "#fff", tag: "🌶️ СКАНДАЛ" };
    }
    return { color: "#00d4ff", border: "#00d4ff", bg: "rgba(0,212,255,0.15)", badgeBg: "#00d4ff", badgeColor: "#000", tag: "🗞️ ПРИВАТНЕ" };
  };

  const selectedPaper = newspapers.find(p => p.id === activePaperId) || newspapers[0];
  const articlesList = selectedPaper?.articles || [];

  const totalPages = Math.ceil(articlesList.length / articlesPerPage);
  const paginatedArticles = articlesList.slice((currentPage - 1) * articlesPerPage, currentPage * articlesPerPage);

  if (newspapers.length === 0) {
    return <WormLoader text="Завантаження преси та свіжих випусків..." />;
  }

  const currentTheme = getPaperTheme(selectedPaper?.name || "");

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1.2rem" }}>
      {/* Верхній Банер з високою контрастністю */}
      <div style={{
        padding: "1.8rem",
        borderRadius: "20px",
        background: "rgba(15, 23, 42, 0.95)",
        border: `2px solid ${currentTheme.border}`,
        boxShadow: `0 0 25px ${currentTheme.bg}`,
        marginBottom: "1.5rem"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.65rem", color: "#ffffff", fontWeight: "800", display: "flex", alignItems: "center", gap: "10px" }}>
              📰 Преса та Фінансові Видавництва
            </h2>
            <p style={{ color: "#e2e8f0", fontSize: "0.95rem", margin: "8px 0 0", fontWeight: "500" }}>
              5 спеціалізованих газет світу. Подавайте скарги на неперевірені новини (3 скарги = видалення, 5 = штраф 15,000 Dirt).
            </p>
          </div>

          {session && (
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                placeholder="Назва нової газети"
                value={paperName}
                onChange={(e) => setPaperName(e.target.value)}
                style={{ padding: "10px 14px", borderRadius: "12px", fontSize: "0.9rem", width: "200px", background: "#0f172a", color: "#fff", border: "1px solid #334155" }}
              />
              <button className="btn" onClick={handleCreatePaper} disabled={loading} style={{ padding: "10px 16px", fontSize: "0.85rem", fontWeight: "bold" }}>
                ➕ Створити (10,000 Dirt)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ВКЛАДКИ ГАЗЕТ ІЗ СТИЛЬНИМ ТЕМНИМ ФОНОМ ТА НЕОНОВОЮ РАМКОЮ */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.9rem",
        marginBottom: "1.5rem"
      }}>
        {newspapers.map(paper => {
          const isSelected = selectedPaper?.id === paper.id;
          const theme = getPaperTheme(paper.name);
          return (
            <button
              key={paper.id}
              onClick={() => handleSelectPaper(paper.id)}
              style={{
                padding: "14px 16px",
                borderRadius: "16px",
                border: `2px solid ${isSelected ? theme.border : "rgba(255,255,255,0.12)"}`,
                background: isSelected ? "#151b28" : "rgba(15,23,42,0.75)",
                textAlign: "left",
                cursor: "pointer",
                transition: "all 0.2s ease",
                boxShadow: isSelected ? `0 0 20px ${theme.border}55` : "none"
              }}
            >
              <div style={{
                fontWeight: isSelected ? "900" : "600",
                fontSize: isSelected ? "0.98rem" : "0.9rem",
                color: isSelected ? "#ffffff" : "#94a3b8",
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
              }}>
                {paper.name}
              </div>
              <div style={{ fontSize: "0.78rem", color: isSelected ? "#e2e8f0" : "#64748b", marginTop: "6px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: isSelected ? "800" : "600", color: isSelected ? theme.color : "#64748b" }}>{theme.tag}</span>
                <span style={{ background: isSelected ? theme.bg : "rgba(255,255,255,0.1)", padding: "2px 8px", borderRadius: "8px", color: isSelected ? theme.color : "#fff", fontWeight: "bold", border: `1px solid ${isSelected ? theme.border : "transparent"}` }}>
                  {paper.articles?.length || 0}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Контент Вибраної Газети */}
      {selectedPaper && (
        <div style={{
          padding: "2rem",
          borderRadius: "20px",
          background: "rgba(15, 23, 42, 0.95)",
          border: `2px solid ${currentTheme.border}`,
          boxShadow: `0 10px 30px rgba(0,0,0,0.6)`
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", borderBottom: `2px solid ${currentTheme.border}`, paddingBottom: "1.2rem", marginBottom: "1.8rem" }}>
            <div>
              <span style={{ background: currentTheme.badgeBg, color: currentTheme.badgeColor, fontWeight: "800", fontSize: "0.8rem", padding: "4px 12px", borderRadius: "8px", letterSpacing: "0.5px" }}>
                {currentTheme.tag}
              </span>
              <h3 style={{ color: "#ffffff", margin: "10px 0 0", fontSize: "1.5rem", fontWeight: "800" }}>
                {selectedPaper.name} {selectedPaper.isClosed ? "⚠️ [ЗАКРИТО ЦБ]" : ""}
              </h3>
              <p style={{ color: "#cbd5e1", fontSize: "0.9rem", margin: "6px 0 0", fontWeight: "500" }}>
                {selectedPaper.isOfficial ? "Офіційне урядове видавництво Центрального Банку" : `Власник видавництва: 👤 ${selectedPaper.owner?.username || "Приватне"}`}
              </p>
            </div>

            {selectedPaper.isClosed && (
              <button className="btn" onClick={() => handlePayFine(selectedPaper.id)} disabled={loading} style={{ fontSize: "0.9rem", background: "#ff0055", color: "#fff", fontWeight: "bold" }}>
                Сплатити штраф ЦБ (15,000 Dirt) & Розблокувати
              </button>
            )}
          </div>

          {/* Форма Публікації для Власника */}
          {session && selectedPaper.ownerId === (session.user as any).id && !selectedPaper.isClosed && (
            <div style={{ padding: "1.4rem", background: "rgba(0,0,0,0.4)", borderRadius: "16px", marginBottom: "1.8rem", border: "1px solid rgba(255,255,255,0.2)" }}>
              <h4 style={{ margin: "0 0 1rem", color: "#fff", fontSize: "1.1rem" }}>✍️ Опублікувати статтю</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <input
                  type="text"
                  placeholder="Заголовок випуску"
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  style={{ padding: "12px", borderRadius: "10px", background: "#0f172a", color: "#fff", border: "1px solid #334155", fontSize: "0.95rem" }}
                />
                <textarea
                  placeholder="Текст статті..."
                  value={artContent}
                  onChange={(e) => setArtContent(e.target.value)}
                  style={{ width: "100%", padding: "12px", borderRadius: "10px", background: "#0f172a", color: "#fff", border: "1px solid #334155", minHeight: "90px", fontFamily: "inherit", fontSize: "0.95rem" }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.9rem", color: "#e2e8f0", cursor: "pointer", fontWeight: "600" }}>
                    <input type="checkbox" checked={isFake} onChange={(e) => setIsFake(e.target.checked)} style={{ width: "auto" }} />
                    Опублікувати як чутки (Шанс скарги від гравців)
                  </label>
                  <button className="btn" onClick={() => handlePublish(selectedPaper.id)} disabled={loading} style={{ padding: "10px 20px", fontWeight: "bold" }}>
                    Опублікувати
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Висококонтрастні Картки Статей */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
            {articlesList.length === 0 ? (
              <div style={{ color: "#cbd5e1", textAlign: "center", padding: "3rem", fontSize: "1.05rem" }}>У цьому видавництві ще немає опублікованих статей. Очікуйте нових випусків!</div>
            ) : (
              paginatedArticles.map((art: any) => (
                <div key={art.id} style={{
                  padding: "1.4rem",
                  borderRadius: "16px",
                  background: "#131926",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  boxShadow: "0 8px 20px rgba(0, 0, 0, 0.4)"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.82rem", color: currentTheme.color, fontWeight: "800", background: currentTheme.bg, padding: "4px 12px", borderRadius: "8px", border: `1px solid ${currentTheme.border}` }}>
                      {art.category || "НОВИНИ"}
                    </span>
                    <span style={{ fontSize: "0.82rem", color: "#94a3b8", fontWeight: "600" }}>
                      📅 {new Date(art.createdAt).toLocaleTimeString()} ({new Date(art.createdAt).toLocaleDateString()})
                    </span>
                  </div>

                  <h3 style={{ margin: "0 0 0.8rem 0", fontSize: "1.3rem", color: "#ffffff", fontWeight: "800", lineHeight: "1.3" }}>
                    {art.title}
                  </h3>
                  
                  <p style={{ color: "#f1f5f9", lineHeight: "1.65", fontSize: "0.98rem", fontWeight: "500", margin: 0 }}>
                    {art.content}
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1.2rem", paddingTop: "0.9rem", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                    <span style={{ fontSize: "0.85rem", color: "#ffd700", fontWeight: "bold" }}>🚨 Скарг гравців: {art.reportsCount} / 3</span>
                    <button
                      className="btn"
                      onClick={() => handleReport(art.id)}
                      style={{
                        padding: "6px 16px",
                        fontSize: "0.85rem",
                        fontWeight: "800",
                        background: "rgba(255, 0, 85, 0.18)",
                        border: "1px solid #ff0055",
                        color: "#ff3366",
                        boxShadow: "0 0 10px rgba(255, 0, 85, 0.3)"
                      }}
                    >
                      🚨 Подати скаргу
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Пагінація */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '1.8rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                style={{ padding: "8px 16px", fontSize: "0.9rem" }}
              >
                ◀ Попередня
              </button>
              
              <span style={{ fontWeight: '800', fontSize: '0.95rem', color: "#ffffff" }}>
                {currentPage} / {totalPages}
              </span>

              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                style={{ padding: "8px 16px", fontSize: "0.9rem" }}
              >
                Наступна ▶
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
