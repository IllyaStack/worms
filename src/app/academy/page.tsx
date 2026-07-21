"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function AcademyPage() {
  const [worms, setWorms] = useState<any[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [trainingId, setTrainingId] = useState<string | null>(null);

  const fetchAcademy = async () => {
    try {
      const res = await fetch("/api/academy");
      if (res.ok) {
        const data = await res.json();
        setWorms(data.worms || []);
        setBalance(data.balance || 0);
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchAcademy();
  }, []);

  const handleTrain = async (wormId: string, role: string) => {
    setTrainingId(wormId);
    try {
      const res = await fetch("/api/academy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wormId, targetRole: role })
      });
      const d = await res.json();
      if (res.ok) {
        alert("✅ " + d.message);
        fetchAcademy();
      } else {
        alert("❌ " + d.message);
      }
    } catch {
      alert("Помилка з'єднання");
    } finally {
      setTrainingId(null);
    }
  };

  // Розрахунок бойових показників всієї армії гравця
  const totalAtk = worms.reduce((s, w) => s + w.atk, 0);
  const totalDef = worms.reduce((s, w) => s + w.def, 0);
  const totalSpeed = worms.reduce((s, w) => s + w.speed, 0);

  const attackersCount = worms.filter(w => w.role === "ATTACKER").length;
  const defendersCount = worms.filter(w => w.role === "DEFENDER").length;
  const scoutsCount = worms.filter(w => w.role === "SCOUT").length;
  const minersCount = worms.filter(w => !w.role || w.role === "MINER").length;

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "ATTACKER": return <span style={{ background: "linear-gradient(135deg, #ff0055, #ff3333)", color: "#fff", padding: "4px 10px", borderRadius: "12px", fontSize: "0.75rem", fontWeight: "bold", boxShadow: "0 0 10px rgba(255,0,85,0.4)" }}>⚔️ Штурмовик</span>;
      case "DEFENDER": return <span style={{ background: "linear-gradient(135deg, #0070ff, #00d4ff)", color: "#fff", padding: "4px 10px", borderRadius: "12px", fontSize: "0.75rem", fontWeight: "bold", boxShadow: "0 0 10px rgba(0,112,255,0.4)" }}>🛡️ Бункерник</span>;
      case "SCOUT": return <span style={{ background: "linear-gradient(135deg, #00ffaa, #00b377)", color: "#000", padding: "4px 10px", borderRadius: "12px", fontSize: "0.75rem", fontWeight: "bold", boxShadow: "0 0 10px rgba(0,255,170,0.4)" }}>⚡ Розвідник</span>;
      default: return <span style={{ background: "rgba(255,255,255,0.08)", color: "#aaa", padding: "4px 10px", borderRadius: "12px", fontSize: "0.75rem", border: "1px solid var(--border)" }}>⛏️ Шахтар</span>;
    }
  };

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1050px", margin: "0 auto", padding: "1rem" }}>
      {/* Хедер сторінки */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ color: "var(--secondary)", margin: 0, fontSize: "1.8rem", textShadow: "0 0 15px rgba(160,0,255,0.3)" }}>
          🪖 Військова Академія Черв'яків
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px", fontSize: "0.92rem" }}>
          Готуйте спеціалізованих воїнів, підвищуйте характеристики та завойовуйте Сектори для своєї коаліції.
        </p>
      </div>

      {loading ? (
        <WormLoader text="Підготовка інспекції Військової Академії..." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* 📊 ВІЙСЬКОВИЙ ШТАБ & СТАТИСТИКА АРМІЇ */}
          <div className="glass-panel" style={{
            padding: "1.5rem",
            background: "linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.9))",
            border: "2px solid var(--secondary)",
            borderRadius: "20px",
            boxShadow: "0 10px 30px rgba(160,0,255,0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "1.5rem" }}>🎖️</span>
                <div>
                  <h3 style={{ margin: 0, color: "#fff", fontSize: "1.2rem" }}>Ваш Військовий Штаб & Бойова Потужність</h3>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Загальний бойовий потенціал ваших черв'яків</span>
                </div>
              </div>

              <div style={{ background: "rgba(0,112,255,0.15)", border: "1px solid var(--primary)", padding: "6px 14px", borderRadius: "14px", fontWeight: "bold", color: "var(--primary)" }}>
                💰 Баланс: {balance.toLocaleString()} Dirt
              </div>
            </div>

            {/* Метрики сили армії */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "0.8rem" }}>
              <div style={{ background: "rgba(255,0,85,0.1)", border: "1px solid #ff0055", padding: "10px 14px", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", color: "#aaa" }}>🗡️ Сила Атаки (ATK)</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#ff0055" }}>{totalAtk} pts</div>
              </div>

              <div style={{ background: "rgba(0,112,255,0.1)", border: "1px solid #0070ff", padding: "10px 14px", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", color: "#aaa" }}>🛡️ Загальний Захист (DEF)</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#0070ff" }}>{totalDef} pts</div>
              </div>

              <div style={{ background: "rgba(0,255,170,0.1)", border: "1px solid #00ffaa", padding: "10px 14px", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", color: "#aaa" }}>⚡ Швидкість / Маневр</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "bold", color: "#00ffaa" }}>{totalSpeed} pts</div>
              </div>

              <div style={{ background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)", padding: "10px 14px", borderRadius: "12px" }}>
                <div style={{ fontSize: "0.75rem", color: "#aaa" }}>🪖 Склад Війська</div>
                <div style={{ fontSize: "0.82rem", fontWeight: "bold", color: "#fff", marginTop: "4px" }}>
                  ⚔️{attackersCount} | 🛡️{defendersCount} | ⚡{scoutsCount} | ⛏️{minersCount}
                </div>
              </div>
            </div>
          </div>

          {/* 📚 КУРСИ НАВЧАННЯ */}
          <div>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.1rem", color: "var(--text-main)" }}>📚 Курси Академії & Спеціалізації</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
              
              <div className="glass-panel" style={{ padding: "1.2rem", borderTop: "4px solid #ff0055", background: "rgba(255,0,85,0.03)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <b style={{ color: "#ff0055", fontSize: "1rem" }}>⚔️ Штурмовик</b>
                  <span style={{ fontSize: "0.8rem", background: "rgba(255,0,85,0.15)", color: "#ff0055", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>2,000 Dirt</span>
                </div>
                <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  Спеціалізується на нищівних штурмах ворожих секторів.
                  <br /><b style={{ color: "#000", background: "rgba(255,255,255,0.85)", padding: "2px 6px", borderRadius: "6px", display: "inline-block", marginTop: "4px" }}>Приріст: +35 ATK | +10 DEF | +15 SPD</b>
                </p>
              </div>

              <div className="glass-panel" style={{ padding: "1.2rem", borderTop: "4px solid #0070ff", background: "rgba(0,112,255,0.03)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <b style={{ color: "#0070ff", fontSize: "1rem" }}>🛡️ Бункерник</b>
                  <span style={{ fontSize: "0.8rem", background: "rgba(0,112,255,0.15)", color: "#0070ff", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>2,000 Dirt</span>
                </div>
                <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  Утримує рубежі та обороняє Сектори коаліції.
                  <br /><b style={{ color: "#000", background: "rgba(255,255,255,0.85)", padding: "2px 6px", borderRadius: "6px", display: "inline-block", marginTop: "4px" }}>Приріст: +10 ATK | +40 DEF | +10 SPD</b>
                </p>
              </div>

              <div className="glass-panel" style={{ padding: "1.2rem", borderTop: "4px solid #00ffaa", background: "rgba(0,255,170,0.03)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <b style={{ color: "#00ffaa", fontSize: "1rem" }}>⚡ Розвідник</b>
                  <span style={{ fontSize: "0.8rem", background: "rgba(0,255,170,0.15)", color: "#00ffaa", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>2,500 Dirt</span>
                </div>
                <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
                  Проникає в тил та має високий коефіцієнт маневру.
                  <br /><b style={{ color: "#000", background: "rgba(255,255,255,0.85)", padding: "2px 6px", borderRadius: "6px", display: "inline-block", marginTop: "4px" }}>Приріст: +20 ATK | +20 DEF | +35 SPD</b>
                </p>
              </div>

            </div>
          </div>

          {/* 📋 КАЗАРМА ЧЕРВ'ЯКІВ */}
          <div>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.1rem", color: "var(--text-main)" }}>📋 Осонабовий Склад Вашої Казарми ({worms.length})</h3>
            {worms.length === 0 ? (
              <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)" }}>
                У вас поки немає черв'яків. придбайте їх на Ринку!
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.2rem" }}>
                {worms.map(w => (
                  <div key={w.id} className="glass-panel" style={{
                    padding: "1.4rem",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    borderRadius: "18px",
                    border: "1px solid var(--border)",
                    background: "rgba(15, 23, 42, 0.7)"
                  }}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                        <b style={{ fontSize: "1.05rem", color: "#fff" }}>{w.name}</b>
                        {getRoleBadge(w.role)}
                      </div>

                      <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                          <span style={{ background: "linear-gradient(135deg, #ffd700, #ff9900)", color: "#000", padding: "3px 10px", borderRadius: "10px", fontWeight: "800", fontSize: "0.82rem", boxShadow: "0 0 12px rgba(255,215,0,0.5)" }}>⭐ Рівень {w.level}</span>
                          <span style={{ background: "rgba(0,112,255,0.2)", border: "1px solid var(--primary)", color: "#00d4ff", padding: "3px 10px", borderRadius: "10px", fontWeight: "bold", fontSize: "0.8rem" }}>⚡ {w.xp} XP</span>
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "#aaa" }}>
                          ⚡ Хешрейт майнінгу: <b>{w.hashRate} Dirt/хв</b>
                        </div>

                        {/* Бойові характеристики */}
                        <div style={{
                          display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px",
                          background: "rgba(0,0,0,0.3)", padding: "8px", borderRadius: "10px", marginTop: "6px",
                          textAlign: "center", fontSize: "0.8rem", fontWeight: "bold"
                        }}>
                          <div style={{ color: "#ff0055" }}>⚔️ ATK<br />{w.atk}</div>
                          <div style={{ color: "#0070ff" }}>🛡️ DEF<br />{w.def}</div>
                          <div style={{ color: "#00ffaa" }}>⚡ SPD<br />{w.speed}</div>
                        </div>
                      </div>
                    </div>

                    {/* Кнопки вишколу */}
                    <div style={{ marginTop: "1.2rem" }}>
                      <div style={{ fontSize: "0.75rem", color: "#aaa", marginBottom: "4px", textAlign: "center" }}>Відправити на вишкіл в Академію:</div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          className="btn"
                          onClick={() => handleTrain(w.id, "ATTACKER")}
                          disabled={trainingId === w.id}
                          style={{ flex: 1, fontSize: "0.72rem", padding: "6px 4px", background: "#ff0055", color: "#fff" }}
                        >
                          ⚔️ Атака
                        </button>
                        <button
                          className="btn"
                          onClick={() => handleTrain(w.id, "DEFENDER")}
                          disabled={trainingId === w.id}
                          style={{ flex: 1, fontSize: "0.72rem", padding: "6px 4px", background: "#0070ff", color: "#fff" }}
                        >
                          🛡️ Захист
                        </button>
                        <button
                          className="btn"
                          onClick={() => handleTrain(w.id, "SCOUT")}
                          disabled={trainingId === w.id}
                          style={{ flex: 1, fontSize: "0.72rem", padding: "6px 4px", background: "#00ffaa", color: "#000" }}
                        >
                          ⚡ Розвід
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
