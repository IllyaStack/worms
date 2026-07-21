"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function MapPage() {
  const [sectors, setSectors] = useState<any[]>([]);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState<any | null>(null);
  const [selectedWormIds, setSelectedWormIds] = useState<string[]>([]);
  const [attacking, setAttacking] = useState(false);

  const fetchMap = async () => {
    try {
      const res = await fetch("/api/map");
      if (res.ok) {
        const data = await res.json();
        setSectors(data.sectors || []);
        setUser(data.user);
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchMap();
    const interval = setInterval(fetchMap, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectWorm = (id: string) => {
    if (selectedWormIds.includes(id)) {
      setSelectedWormIds(prev => prev.filter(x => x !== id));
    } else {
      setSelectedWormIds(prev => [...prev, id]);
    }
  };

  const handleAttack = async () => {
    if (!selectedSector || selectedWormIds.length === 0) return;
    setAttacking(true);

    try {
      const res = await fetch("/api/map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectorId: selectedSector.id, selectedWormIds })
      });
      const d = await res.json();
      alert((d.success ? "🎉 " : "💥 ") + d.message);
      if (d.success) {
        setSelectedSector(null);
        setSelectedWormIds([]);
        fetchMap();
      }
    } catch {
      alert("Помилка при виконанні атаки");
    } finally {
      setAttacking(false);
    }
  };

  // Статистика всієї армії юзера
  const myWorms = user?.worms || [];
  const armyTotalAtk = myWorms.reduce((s: number, w: any) => s + w.atk, 0);
  const armyTotalDef = myWorms.reduce((s: number, w: any) => s + w.def, 0);
  const readyAttackers = myWorms.filter((w: any) => w.role === "ATTACKER" || w.atk > 10).length;

  // Розрахунок сили обраного загону в модалці
  const selectedWormsList = myWorms.filter((w: any) => selectedWormIds.includes(w.id));
  const squadAttackForce = selectedWormsList.reduce((s: number, w: any) => s + w.atk + (w.speed * 0.5) + (w.level * 5), 0);
  const targetDefenseForce = selectedSector ? selectedSector.fortification : 0;
  const isWinningOdds = squadAttackForce >= targetDefenseForce;

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "MINING": return <span style={{ background: "#ffb000", color: "#000", padding: "3px 8px", borderRadius: "10px", fontSize: "0.75rem", fontWeight: "bold" }}>⛏️ Майнінг</span>;
      case "DEFENSE": return <span style={{ background: "#0070ff", color: "#fff", padding: "3px 8px", borderRadius: "10px", fontSize: "0.75rem", fontWeight: "bold" }}>🛡️ Оборона</span>;
      case "TREASURY": return <span style={{ background: "#00ffaa", color: "#000", padding: "3px 8px", borderRadius: "10px", fontSize: "0.75rem", fontWeight: "bold" }}>💰 Казна</span>;
      case "MILITARY": return <span style={{ background: "#ff0055", color: "#fff", padding: "3px 8px", borderRadius: "10px", fontSize: "0.75rem", fontWeight: "bold" }}>⚔️ Цитадель</span>;
      default: return null;
    }
  };

  // Групування 16 секторів за 4 зонами
  const zones = [
    { title: "⛏️ Зона A: Промислові Шахти (Mining Zone)", prefix: "SEC-A" },
    { title: "🛡️ Зона B: Оборонні Редути (Defense Zone)", prefix: "SEC-B" },
    { title: "💰 Зона C: Казначейські Оазиси (Treasury Zone)", prefix: "SEC-C" },
    { title: "⚔️ Зона D: Військові Цитаделі (Military Zone)", prefix: "SEC-D" },
  ];

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      {/* Хедер */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ color: "#00ffaa", margin: 0, fontSize: "1.8rem", textShadow: "0 0 15px rgba(0,255,170,0.3)" }}>
          🗺️ Карта Секторів & Військовий Штаб
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px", fontSize: "0.92rem" }}>
          16 Стратегічних Секторів світу. Захоплюйте території армією своєї коаліції для отримання ресурсів та контролю.
        </p>
      </div>

      {loading ? (
        <WormLoader text="Сканування тактичної карти секторів..." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
          
          {/* 🪖 ІНФОРМАЦІЙНА ПАНЕЛЬ АРМІЇ ГРАВЦЯ */}
          <div className="glass-panel" style={{
            padding: "1.2rem 1.5rem",
            background: "linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.9))",
            border: "2px solid #00ffaa",
            borderRadius: "18px",
            boxShadow: "0 8px 25px rgba(0,255,170,0.15)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <b style={{ color: "#00ffaa", fontSize: "1.1rem" }}>🪖 Ваш Військовий Штаб & Стан Армії</b>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  Коаліція: <b style={{ color: user?.coalition ? "#00ffaa" : "#aaa" }}>{user?.coalition?.name || "Не перебуває у коаліції"}</b>
                </div>
              </div>

              <div style={{ display: "flex", gap: "15px", flexWrap: "wrap", fontSize: "0.88rem", fontWeight: "bold" }}>
                <div style={{ background: "rgba(255,0,85,0.12)", border: "1px solid #ff0055", padding: "6px 12px", borderRadius: "10px", color: "#ff0055" }}>
                  🗡️ Атака Армії: {armyTotalAtk} pts
                </div>
                <div style={{ background: "rgba(0,112,255,0.12)", border: "1px solid #0070ff", padding: "6px 12px", borderRadius: "10px", color: "#0070ff" }}>
                  🛡️ Захист Армії: {armyTotalDef} pts
                </div>
                <div style={{ background: "rgba(255,255,255,0.08)", border: "1px solid var(--border)", padding: "6px 12px", borderRadius: "10px", color: "#fff" }}>
                  🪖 Готових бійців: {readyAttackers}/{myWorms.length}
                </div>
              </div>
            </div>
          </div>

          {/* 🗺️ 4 ЗОНИ СЕКТОРІВ */}
          {zones.map(zone => {
            const zoneSectors = sectors.filter(s => s.code.startsWith(zone.prefix));
            return (
              <div key={zone.prefix}>
                <h3 style={{ margin: "0 0 12px", fontSize: "1.1rem", color: "#fff" }}>{zone.title}</h3>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                  gap: "1.2rem"
                }}>
                  {zoneSectors.map(sec => {
                    const isMine = user?.coalitionId && sec.coalitionId === user.coalitionId;
                    const isEnemy = sec.coalitionId && !isMine;

                    let statusBadge = (
                      <span style={{ fontSize: "0.72rem", background: "rgba(0,112,255,0.15)", color: "#0070ff", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                        🛡️ Вільна Земля
                      </span>
                    );
                    if (isMine) {
                      statusBadge = (
                        <span style={{ fontSize: "0.72rem", background: "rgba(0,255,170,0.2)", color: "#00ffaa", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                          🟢 ВАША ТЕРИТОРІЯ
                        </span>
                      );
                    } else if (isEnemy) {
                      statusBadge = (
                        <span style={{ fontSize: "0.72rem", background: "rgba(255,0,85,0.2)", color: "#ff0055", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                          ⚔️ ВОРОЖИЙ СЕКТОР
                        </span>
                      );
                    }

                    return (
                      <div
                        key={sec.id}
                        className="glass-panel"
                        style={{
                          padding: "1.3rem",
                          border: `2px solid ${isMine ? "#00ffaa" : isEnemy ? "#ff0055" : "rgba(255,255,255,0.1)"}`,
                          background: isMine ? "rgba(0, 255, 170, 0.05)" : isEnemy ? "rgba(255, 0, 85, 0.05)" : "rgba(15, 23, 42, 0.7)",
                          borderRadius: "18px",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between"
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <span style={{ fontSize: "0.75rem", color: "#aaa", fontWeight: "bold" }}>{sec.code}</span>
                            {getTypeBadge(sec.type)}
                          </div>

                          <h4 style={{ margin: "0 0 0.4rem", fontSize: "1.15rem", color: "#fff" }}>{sec.name}</h4>
                          <div style={{ marginBottom: "0.6rem" }}>{statusBadge}</div>

                          <div style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: "bold", marginBottom: "0.6rem" }}>
                            🎁 Бонус: {sec.bonusText}
                          </div>

                          <div style={{ fontSize: "0.82rem", color: "#ffffff", display: "flex", flexDirection: "column", gap: "3px" }}>
                            <div style={{ color: "#ffffff", fontWeight: "600" }}>Володар: <b style={{ color: sec.coalition ? "#00ffaa" : "#e2e8f0" }}>{sec.coalition?.name || "🛡️ Без господаря"}</b></div>
                            <div style={{ color: "#ffffff", fontWeight: "600" }}>Укріплення: <b style={{ color: "#00d4ff" }}>🛡️ {sec.fortification} DEF</b></div>
                          </div>
                        </div>

                        <div style={{ marginTop: "1.2rem" }}>
                          {isMine ? (
                            <div style={{ fontSize: "0.8rem", color: "#00ffaa", textAlign: "center", fontWeight: "bold", padding: "6px", background: "rgba(0,255,170,0.1)", borderRadius: "8px" }}>
                              ✅ Захищено Вашою Коаліцією
                            </div>
                          ) : (
                            <button
                              className="btn"
                              onClick={() => {
                                setSelectedSector(sec);
                                setSelectedWormIds([]);
                              }}
                              style={{
                                width: "100%",
                                padding: "8px",
                                fontSize: "0.82rem",
                                background: isEnemy ? "#ff0055" : "var(--primary)",
                                color: "#fff",
                                border: "none"
                              }}
                            >
                              ⚔️ Штурмувати Сектор
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* МОДАЛКА ШТУРМУ З ЛАЙВ-РАХУНКОВИМ МЕТРОМ ШАНСІВ */}
          {selectedSector && (
            <div style={{
              position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
              background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
              display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "1rem"
            }}>
              <div className="glass-panel" style={{
                width: "100%", maxWidth: "520px", padding: "1.8rem", borderRadius: "24px",
                border: "2px solid var(--primary)", background: "rgba(15, 23, 42, 0.95)", color: "#fff"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div>
                    <h3 style={{ margin: 0, color: "var(--primary)", fontSize: "1.2rem" }}>⚔️ Штурмовий Загін: {selectedSector.name}</h3>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Код: {selectedSector.code} | Оборона: 🛡️ {targetDefenseForce} DEF</span>
                  </div>
                  <button onClick={() => setSelectedSector(null)} style={{ background: "none", border: "none", color: "#aaa", fontSize: "1.4rem", cursor: "pointer" }}>✕</button>
                </div>

                {/* Рахунковий метр шансів битви */}
                <div style={{
                  background: isWinningOdds ? "rgba(0, 255, 170, 0.12)" : "rgba(255, 0, 85, 0.12)",
                  border: `1px solid ${isWinningOdds ? "#00ffaa" : "#ff0055"}`,
                  padding: "10px 14px", borderRadius: "14px", marginBottom: "1rem", textAlign: "center"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", fontWeight: "bold" }}>
                    <span>🗡️ Атака Загону: {squadAttackForce.toFixed(0)}</span>
                    <span>🛡️ Захист Сектора: {targetDefenseForce}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", marginTop: "4px", color: isWinningOdds ? "#00ffaa" : "#ff0055", fontWeight: "bold" }}>
                    {selectedWormIds.length === 0
                      ? "⚠️ Виберіть бійців для оцінки шансів"
                      : isWinningOdds
                        ? "🔥 Шанс Перемоги: 100% (Загін пробиває оборону!)"
                        : "💥 Недостатньо сили! Підсильте армію або виберіть більше бійців"}
                  </div>
                </div>

                {/* Заголовок списку з кнопкою "Вибрати усіх" без обмежень */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontSize: "0.8rem", color: "#aaa" }}>Обрано бійців: <b>{selectedWormIds.length}</b> (без обмежень)</span>
                  <button
                    onClick={() => {
                      if (selectedWormIds.length === myWorms.length) setSelectedWormIds([]);
                      else setSelectedWormIds(myWorms.map((w: any) => w.id));
                    }}
                    style={{ background: "rgba(0,112,255,0.2)", border: "1px solid var(--primary)", color: "var(--primary)", borderRadius: "8px", padding: "4px 10px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer" }}
                  >
                    {selectedWormIds.length === myWorms.length ? "Очистити вибір" : "⚡ Вибрати Усіх Бійців"}
                  </button>
                </div>

                {/* Список бійців */}
                <div style={{ maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", marginBottom: "1.2rem" }}>
                  {myWorms.length === 0 ? (
                    <div style={{ textAlign: "center", color: "#aaa", fontSize: "0.85rem" }}>У вас немає черв'яків для атаки!</div>
                  ) : (
                    myWorms.map((w: any) => {
                      const selected = selectedWormIds.includes(w.id);
                      return (
                        <div
                          key={w.id}
                          onClick={() => handleSelectWorm(w.id)}
                          style={{
                            padding: "8px 12px",
                            borderRadius: "12px",
                            border: `1px solid ${selected ? "#00ffaa" : "rgba(255,255,255,0.1)"}`,
                            background: selected ? "rgba(0, 255, 170, 0.15)" : "rgba(255,255,255,0.03)",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                          }}
                        >
                          <div>
                            <b style={{ color: "#fff" }}>{w.name}</b> (Lvl {w.level})
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              ⚔️ ATK: {w.atk} | 🛡️ DEF: {w.def} | Role: {w.role}
                            </div>
                          </div>
                          <span style={{ fontSize: "1.2rem" }}>{selected ? "✅" : "➕"}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button className="btn btn-secondary" onClick={() => setSelectedSector(null)} style={{ flex: 1 }}>Скасувати</button>
                  <button className="btn" onClick={handleAttack} disabled={attacking || selectedWormIds.length === 0} style={{ flex: 1, background: "#ff0055", color: "#fff", border: "none" }}>
                    🚀 Розпочати Штурм!
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
