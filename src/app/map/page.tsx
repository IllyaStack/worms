"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function MapPage() {
  const [sectors, setSectors] = useState<any[]>([]);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSector, setSelectedSector] = useState<any | null>(null);
  const [stationModalSector, setStationModalSector] = useState<any | null>(null);
  const [selectedWormIds, setSelectedWormIds] = useState<string[]>([]);
  const [attacking, setAttacking] = useState(false);
  const [stationing, setStationing] = useState(false);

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
    const interval = setInterval(fetchMap, 6000);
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
        body: JSON.stringify({ action: "ATTACK", sectorId: selectedSector.id, selectedWormIds })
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

  const handleStationWorm = async (wormId: string, sectorId: string) => {
    setStationing(true);
    try {
      const res = await fetch("/api/map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "STATION_WORM", wormId, sectorId })
      });
      const d = await res.json();
      alert(d.message);
      fetchMap();
    } catch {
      alert("Помилка закріплення черв'яка");
    } finally {
      setStationing(false);
    }
  };

  const handleUnstationWorm = async (wormId: string) => {
    setStationing(true);
    try {
      const res = await fetch("/api/map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UNSTATION_WORM", wormId })
      });
      const d = await res.json();
      alert(d.message);
      fetchMap();
    } catch {
      alert("Помилка повернення черв'яка з гарнізону");
    } finally {
      setStationing(false);
    }
  };

  const myWorms = user?.worms || [];
  const armyTotalAtk = myWorms.reduce((s: number, w: any) => s + w.atk, 0);
  const armyTotalDef = myWorms.reduce((s: number, w: any) => s + w.def, 0);
  const readyAttackers = myWorms.filter((w: any) => w.role === "ATTACKER" || w.atk > 10).length;

  const selectedWormsList = myWorms.filter((w: any) => selectedWormIds.includes(w.id));
  const squadAttackForce = selectedWormsList.reduce((s: number, w: any) => s + w.atk + (w.speed * 0.5) + (w.level * 5), 0);
  const targetDefenseForce = selectedSector ? (selectedSector.fortification + (selectedSector.stationedWorms?.reduce((s: number, w: any) => s + (w.hp >= 30 ? w.def : 0), 0) || 0)) : 0;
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
        <h1 style={{ color: "#000000", margin: 0, fontSize: "1.85rem", fontWeight: "900" }}>
          🗺️ Карта Секторів, Закріплення Гарнізону & Битви
        </h1>
        <p style={{ color: "#334155", marginTop: "4px", fontSize: "0.95rem", fontWeight: "600" }}>
          Закріплюйте черв'яків у сектори для посилення Оборони. При захопленні сектору всі черв'яки гарнізону переходять переможцю з 10 HP (+5 HP/хв відновлення).
        </p>
      </div>

      {loading ? (
        <WormLoader text="Сканування тактичної карти секторів..." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
          
          {/* 🪖 ІНФОРМАЦІЙНА ПАНЕЛЬ АРМІЇ ГРАВЦЯ */}
          <div className="glass-panel" style={{
            padding: "1.2rem 1.5rem",
            background: "#ffffff",
            border: "2px solid #00cc88",
            borderRadius: "18px",
            boxShadow: "0 6px 20px rgba(0,0,0,0.08)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <b style={{ color: "#000000", fontSize: "1.15rem", fontWeight: "900" }}>🪖 Ваш Військовий Штаб & Стан Армії</b>
                <div style={{ fontSize: "0.88rem", color: "#334155", marginTop: "2px", fontWeight: "700" }}>
                  Коаліція: <b style={{ color: user?.coalition ? "#047857" : "#64748b" }}>{user?.coalition?.name || "Не перебуває у коаліції"}</b>
                </div>
              </div>

              <div style={{ display: "flex", gap: "15px", flexWrap: "wrap", fontSize: "0.88rem", fontWeight: "900" }}>
                <div style={{ background: "#fff1f2", border: "1px solid #ff0055", padding: "6px 12px", borderRadius: "10px", color: "#be123c" }}>
                  🗡️ Атака Армії: {armyTotalAtk} pts
                </div>
                <div style={{ background: "#f0f9ff", border: "1px solid #0070ff", padding: "6px 12px", borderRadius: "10px", color: "#0369a1" }}>
                  🛡️ Захист Армії: {armyTotalDef} pts
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", padding: "6px 12px", borderRadius: "10px", color: "#0f172a" }}>
                  🪖 Всього черв'яків: {myWorms.length}
                </div>
              </div>
            </div>
          </div>

          {/* 🗺️ 4 ЗОНИ СЕКТОРІВ В ЧОРНОМУ КОЛЬОРІ */}
          {zones.map(zone => {
            const zoneSectors = sectors.filter(s => s.code.startsWith(zone.prefix));
            return (
              <div key={zone.prefix}>
                <h3 style={{ margin: "0 0 12px", fontSize: "1.2rem", color: "#000000", fontWeight: "900" }}>{zone.title}</h3>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                  gap: "1.2rem"
                }}>
                  {zoneSectors.map(sec => {
                    const isMine = user?.coalitionId && sec.coalitionId === user.coalitionId;
                    const isEnemy = sec.coalitionId && !isMine;

                    const garrisonWorms = sec.stationedWorms || [];
                    const totalGarrisonDef = garrisonWorms.reduce((s: number, w: any) => s + (w.hp >= 30 ? w.def : 0), 0);
                    const totalGarrisonAtk = garrisonWorms.reduce((s: number, w: any) => s + (w.hp >= 30 ? w.atk : 0), 0);

                    let statusBadge = (
                      <span style={{ fontSize: "0.75rem", background: "#e0f2fe", color: "#0369a1", padding: "3px 10px", borderRadius: "8px", fontWeight: "900" }}>
                        🛡️ Вільна Земля
                      </span>
                    );
                    if (isMine) {
                      statusBadge = (
                        <span style={{ fontSize: "0.75rem", background: "#d1fae5", color: "#047857", padding: "3px 10px", borderRadius: "8px", fontWeight: "900" }}>
                          🟢 ВАША ТЕРИТОРІЯ
                        </span>
                      );
                    } else if (isEnemy) {
                      statusBadge = (
                        <span style={{ fontSize: "0.75rem", background: "#ffe4e6", color: "#be123c", padding: "3px 10px", borderRadius: "8px", fontWeight: "900" }}>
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
                          border: `2px solid ${isMine ? "#00cc88" : isEnemy ? "#ff0055" : "rgba(0,0,0,0.15)"}`,
                          background: isMine ? "#e6fff5" : isEnemy ? "#fff1f2" : "#ffffff",
                          borderRadius: "18px",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          boxShadow: "0 4px 15px rgba(0,0,0,0.06)"
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <span style={{ fontSize: "0.85rem", color: "#000000", fontWeight: "900" }}>{sec.code}</span>
                            {getTypeBadge(sec.type)}
                          </div>

                          <h4 style={{ margin: "0 0 0.4rem", fontSize: "1.2rem", color: "#000000", fontWeight: "900" }}>{sec.name}</h4>
                          <div style={{ marginBottom: "0.6rem" }}>{statusBadge}</div>

                          <div style={{ fontSize: "0.88rem", color: "#b45309", fontWeight: "900", marginBottom: "0.6rem" }}>
                            🎁 {sec.bonusText}
                          </div>

                          <div style={{ fontSize: "0.88rem", color: "#000000", fontWeight: "800", display: "flex", flexDirection: "column", gap: "4px" }}>
                            <div>Володар: <b style={{ color: sec.coalition ? "#047857" : "#475569", fontWeight: "900" }}>{sec.coalition?.name || "🛡️ Без господаря"}</b></div>
                            <div>Базовий Захист: <b style={{ color: "#0369a1", fontWeight: "900" }}>🛡️ {sec.fortification} DEF</b></div>
                            <div>Гарнізон (Черв'яки): <b style={{ color: "#be123c", fontWeight: "900" }}>🪱 {garrisonWorms.length} бійців (+{totalGarrisonDef} DEF / +{totalGarrisonAtk} ATK)</b></div>
                          </div>

                          {/* Список загіну у секторі з ХП барчиком */}
                          {garrisonWorms.length > 0 && (
                            <div style={{ marginTop: "8px", background: "rgba(0,0,0,0.06)", padding: "8px", borderRadius: "10px", fontSize: "0.8rem", color: "#000000" }}>
                              <b style={{ color: "#000000", fontWeight: "900" }}>Бійці гарнізону:</b>
                              <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>
                                {garrisonWorms.map((gw: any) => (
                                  <div key={gw.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#000000", fontWeight: "800" }}>
                                    <span>{gw.name} ({gw.owner?.username || 'Боєць'})</span>
                                    <span style={{ color: gw.hp < 30 ? "#be123c" : "#047857", fontWeight: "900" }}>
                                      ❤️ {gw.hp || 100}/{gw.maxHp || 100} HP {gw.hp < 30 ? "[ПОРАНЕНИЙ]" : ""}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ marginTop: "1.2rem", display: "flex", flexDirection: "column", gap: "8px" }}>
                          {isMine ? (
                            <button
                              className="btn"
                              onClick={() => setStationModalSector(sec)}
                              style={{ padding: "8px", fontSize: "0.85rem", background: "#00cc88", color: "#ffffff", fontWeight: "900" }}
                            >
                              🛡️ Закріпити / Управління Гарнізоном
                            </button>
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
                                fontSize: "0.88rem",
                                background: isEnemy ? "#ff0055" : "var(--primary)",
                                color: "#ffffff",
                                fontWeight: "900",
                                border: "none"
                              }}
                            >
                              ⚔️ Штурмувати Сектор (Захопити Бійців)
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

          {/* 🛡️ МОДАЛКА ЗАКРІПЛЕННЯ ЧЕРВ'ЯКІВ У ГАРНІЗОН */}
          {stationModalSector && (
            <div style={{
              position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
              background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
              display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "1rem"
            }}>
              <div className="glass-panel" style={{
                width: "100%", maxWidth: "540px", padding: "1.8rem", borderRadius: "24px",
                border: "2px solid #00cc88", background: "#ffffff", color: "#000000",
                maxHeight: "90vh", overflowY: "auto"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div>
                    <h3 style={{ margin: 0, color: "#000000", fontSize: "1.25rem", fontWeight: "900" }}>🛡️ Гарнізон Сектора: {stationModalSector.name}</h3>
                    <span style={{ fontSize: "0.82rem", color: "#334155", fontWeight: "700" }}>Закріпіть своїх черв'яків для захисту та посилення території</span>
                  </div>
                  <button onClick={() => setStationModalSector(null)} style={{ background: "none", border: "none", color: "#000", fontSize: "1.4rem", cursor: "pointer", fontWeight: "bold" }}>✕</button>
                </div>

                <div style={{ maxHeight: "300px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", marginBottom: "1.2rem" }}>
                  {myWorms.length === 0 ? (
                    <div style={{ textAlign: "center", color: "#64748b", fontSize: "0.85rem", fontWeight: "bold" }}>У вас немає черв'яків у власності!</div>
                  ) : (
                    myWorms.map((w: any) => {
                      const isStationedHere = w.stationedSectorId === stationModalSector.id;
                      const isStationedElsewhere = w.stationedSectorId && !isStationedHere;

                      return (
                        <div
                          key={w.id}
                          style={{
                            padding: "10px 14px",
                            borderRadius: "12px",
                            border: `1px solid ${isStationedHere ? "#00cc88" : "rgba(0,0,0,0.12)"}`,
                            background: isStationedHere ? "#e6fff5" : "#f8fafc",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                          }}
                        >
                          <div>
                            <b style={{ color: "#000000", fontWeight: "900" }}>{w.name}</b> (Lvl {w.level})
                            <div style={{ fontSize: "0.8rem", color: "#334155", fontWeight: "700" }}>
                              🗡️ ATK: {w.atk} | 🛡️ DEF: {w.def} | ❤️ HP: {w.hp || 100}/{w.maxHp || 100}
                            </div>
                          </div>

                          {isStationedHere ? (
                            <button
                              onClick={() => handleUnstationWorm(w.id)}
                              disabled={stationing}
                              style={{ background: "#ff0055", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "8px", fontWeight: "900", fontSize: "0.8rem", cursor: "pointer" }}
                            >
                              🔓 Забрати
                            </button>
                          ) : isStationedElsewhere ? (
                            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>В іншому секторі</span>
                          ) : (
                            <button
                              onClick={() => handleStationWorm(w.id, stationModalSector.id)}
                              disabled={stationing}
                              style={{ background: "#00cc88", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "8px", fontWeight: "900", fontSize: "0.8rem", cursor: "pointer" }}
                            >
                              🛡️ Закріпити
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <button className="btn btn-secondary" onClick={() => setStationModalSector(null)} style={{ width: "100%", fontWeight: "900" }}>Закрити</button>
              </div>
            </div>
          )}

          {/* ⚔️ МОДАЛКА ШТУРМУ З ЛАЙВ-РАХУНКОВИМ МЕТРОМ ШАНСІВ */}
          {selectedSector && (
            <div style={{
              position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
              background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
              display: "flex", justifyContent: "center", alignItems: "center", zIndex: 10000, padding: "1rem"
            }}>
              <div className="glass-panel" style={{
                width: "100%", maxWidth: "520px", padding: "1.8rem", borderRadius: "24px",
                border: "2px solid var(--primary)", background: "#ffffff", color: "#000000",
                maxHeight: "90vh", overflowY: "auto"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div>
                    <h3 style={{ margin: 0, color: "#000000", fontSize: "1.25rem", fontWeight: "900" }}>⚔️ Штурмовий Загін: {selectedSector.name}</h3>
                    <span style={{ fontSize: "0.82rem", color: "#334155", fontWeight: "700" }}>Загальна Оборона Ворога: 🛡️ {targetDefenseForce} DEF</span>
                  </div>
                  <button onClick={() => setSelectedSector(null)} style={{ background: "none", border: "none", color: "#000", fontSize: "1.4rem", cursor: "pointer", fontWeight: "bold" }}>✕</button>
                </div>

                {/* Рахунковий метр шансів битви */}
                <div style={{
                  background: isWinningOdds ? "#e6fff5" : "#ffe4e6",
                  border: `2px solid ${isWinningOdds ? "#00cc88" : "#ff0055"}`,
                  padding: "10px 14px", borderRadius: "14px", marginBottom: "1rem", textAlign: "center"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", fontWeight: "900", color: "#000000" }}>
                    <span>🗡️ Атака Загону: {squadAttackForce.toFixed(0)}</span>
                    <span>🛡️ Захист Сектора + Гарнізон: {targetDefenseForce}</span>
                  </div>
                  <div style={{ fontSize: "0.85rem", marginTop: "4px", color: isWinningOdds ? "#047857" : "#be123c", fontWeight: "900" }}>
                    {selectedWormIds.length === 0
                      ? "⚠️ Виберіть бійців для оцінки шансів"
                      : isWinningOdds
                        ? `🔥 Шанс Перемоги: 100%! Захопить сектор та ${selectedSector.stationedWorms?.length || 0} черв'яків ворога у ваші руки (10 HP)!`
                        : "💥 Недостатньо сили! Підсильте армію або виберіть більше бійців"}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontSize: "0.85rem", color: "#000000", fontWeight: "800" }}>Обрано бійців: <b>{selectedWormIds.length}</b></span>
                  <button
                    onClick={() => {
                      if (selectedWormIds.length === myWorms.length) setSelectedWormIds([]);
                      else setSelectedWormIds(myWorms.map((w: any) => w.id));
                    }}
                    style={{ background: "rgba(0,112,255,0.12)", border: "1px solid var(--primary)", color: "var(--primary)", borderRadius: "8px", padding: "4px 10px", fontSize: "0.8rem", fontWeight: "900", cursor: "pointer" }}
                  >
                    {selectedWormIds.length === myWorms.length ? "Очистити вибір" : "⚡ Вибрати Усіх Бійців"}
                  </button>
                </div>

                {/* Список бійців */}
                <div style={{ maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px", marginBottom: "1.2rem" }}>
                  {myWorms.length === 0 ? (
                    <div style={{ textAlign: "center", color: "#64748b", fontSize: "0.85rem", fontWeight: "bold" }}>У вас немає черв'яків для атаки!</div>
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
                            border: `1px solid ${selected ? "#00cc88" : "rgba(0,0,0,0.12)"}`,
                            background: selected ? "#e6fff5" : "#f8fafc",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                          }}
                        >
                          <div>
                            <b style={{ color: "#000000", fontWeight: "900" }}>{w.name}</b> (Lvl {w.level})
                            <div style={{ fontSize: "0.8rem", color: "#334155", fontWeight: "700" }}>
                              🗡️ ATK: {w.atk} | 🛡️ DEF: {w.def} | ❤️ HP: {w.hp || 100}/{w.maxHp || 100}
                            </div>
                          </div>
                          <span style={{ fontSize: "1.2rem" }}>{selected ? "✅" : "➕"}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button className="btn btn-secondary" onClick={() => setSelectedSector(null)} style={{ flex: 1, fontWeight: "900" }}>Скасувати</button>
                  <button className="btn" onClick={handleAttack} disabled={attacking || selectedWormIds.length === 0} style={{ flex: 1, background: "#ff0055", color: "#fff", border: "none", fontWeight: "900" }}>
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
