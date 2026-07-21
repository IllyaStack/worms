"use client";

import { useState, useEffect, useRef } from "react";
import WormLoader from "@/components/WormLoader";
import TradeChatBox from "@/components/TradeChatBox";

type Rarity = "COMMON" | "RARE" | "EPIC" | "LEGENDARY" | "BOSS" | "ANICHKIN" | "CHARLIE_KIRKA";

const RarityColors: Record<Rarity, string> = {
  COMMON: "#808080", RARE: "#0070ff", EPIC: "#a000ff",
  LEGENDARY: "#ffb000", BOSS: "#ff0055", ANICHKIN: "#00ffaa", CHARLIE_KIRKA: "#ff9900",
};
const RarityLabels: Record<Rarity, string> = {
  COMMON: "Звичайний", RARE: "Рідкісний", EPIC: "Епічний",
  LEGENDARY: "Легендарний", BOSS: "БОС", ANICHKIN: "Анічкін", CHARLIE_KIRKA: "Чарлі Кирка",
};

function MiniWormCard({ worm, dimmed = false }: { worm: any; dimmed?: boolean }) {
  const color = RarityColors[worm.rarity as Rarity] || "#808080";
  return (
    <div style={{
      background: dimmed ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.6)",
      border: `2px solid ${color}`,
      borderRadius: "12px",
      padding: "1rem",
      opacity: dimmed ? 0.6 : 1,
      display: "flex",
      flexDirection: "column",
      gap: "0.5rem",
      minWidth: "160px",
      boxShadow: dimmed ? "none" : `0 0 12px ${color}44`,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <div style={{
          width: "38px", height: "38px", borderRadius: "50%",
          border: `2px solid ${color}`, display: "flex",
          alignItems: "center", justifyContent: "center", fontSize: "20px",
          background: "rgba(0,0,0,0.05)", flexShrink: 0
        }}>🐛</div>
        <div>
          <p style={{ margin: 0, fontWeight: "bold", fontSize: "0.9rem", color }}>{worm.name}</p>
          <span style={{ fontSize: "0.75rem", color: "#666" }}>{RarityLabels[worm.rarity as Rarity]}</span>
        </div>
      </div>
      <div style={{ fontSize: "0.8rem", display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "#888" }}>Продуктивність:</span>
        <b>{worm.hashRate} Dirt/хв</b>
      </div>
      <div style={{ fontSize: "0.8rem", display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "#888" }}>Рівень:</span>
        <b>Lv.{worm.level || 1}</b>
      </div>
    </div>
  );
}

function TradeVisualizer({ offered, requested, direction }: {
  offered: any; requested: any; direction: "incoming" | "outgoing";
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", justifyContent: "center", margin: "1rem 0" }}>
      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: "0.75rem", color: "#888", margin: "0 0 6px" }}>
          {direction === "incoming" ? "Він пропонує" : "Ви даєте"}
        </p>
        <MiniWormCard worm={offered} />
      </div>

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: "4px",
        padding: "12px 16px", borderRadius: "12px",
        background: direction === "incoming"
          ? "linear-gradient(135deg, rgba(0,255,170,0.15), rgba(0,112,255,0.15))"
          : "linear-gradient(135deg, rgba(255,80,80,0.15), rgba(160,0,255,0.15))",
      }}>
        <span style={{ fontSize: "1.5rem" }}>{direction === "incoming" ? "🤝" : "📤"}</span>
        <span style={{ fontSize: "0.8rem", fontWeight: "bold", color: direction === "incoming" ? "#00ffaa" : "#a000ff" }}>
          {direction === "incoming" ? "ОБМІН" : "ПРОПОЗИЦІЯ"}
        </span>
        <span style={{ fontSize: "1.2rem" }}>⇄</span>
      </div>

      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: "0.75rem", color: "#888", margin: "0 0 6px" }}>
          {direction === "incoming" ? "Він хоче від вас" : "Ви хочете натомість"}
        </p>
        <MiniWormCard worm={requested} />
      </div>
    </div>
  );
}

export default function TradePage() {
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);
  const [myWorms, setMyWorms] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [tab, setTab] = useState<"incoming" | "outgoing" | "create">("incoming");

  // Форма нового трейду
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);
  const [theirWorms, setTheirWorms] = useState<any[]>([]);
  const [mySelectedWorm, setMySelectedWorm] = useState<string>("");
  const [theirSelectedWorm, setTheirSelectedWorm] = useState<string>("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  const prevIncomingCount = useRef(0);

  const fetchData = async () => {
    try {
      const [tradeRes, myWormsRes, playersRes] = await Promise.all([
        fetch("/api/trade"),
        fetch("/api/worms/my"),
        fetch("/api/users")
      ]);

      if (tradeRes.ok) {
        const data = await tradeRes.json();
        const newIncoming = data.incoming || [];

        // Якщо прийшли нові вхідні трейди — програємо звук і показуємо сповіщення
        if (newIncoming.length > prevIncomingCount.current && prevIncomingCount.current !== 0) {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("🔄 Новий трейд-запит!", { body: "До вас надійшла нова пропозиція обміну черв'яками!" });
          }
        }
        prevIncomingCount.current = newIncoming.length;

        setIncoming(newIncoming);
        setOutgoing(data.outgoing || []);
      }

      if (myWormsRes.ok) setMyWorms(await myWormsRes.json());
      if (playersRes.ok) {
        const pData = await playersRes.json();
        setPlayers(Array.isArray(pData) ? pData : pData.users || []);
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    // Запросити дозвіл на сповіщення
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchTheirWorms = async (playerId: string) => {
    try {
      const res = await fetch(`/api/users/${playerId}`);
      if (res.ok) {
        const data = await res.json();
        setTheirWorms(data.worms || []);
      }
    } catch (e) {}
  };

  const handleAction = async (id: string, action: "ACCEPT" | "REJECT") => {
    setActionLoading(id + action);
    try {
      const res = await fetch("/api/trade", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: id, action })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchData();
      } else {
        alert(data.message || "Помилка");
      }
    } catch (e) {
      alert("Помилка при обробці трейду");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (id: string) => {
    setActionLoading(id + "CANCEL");
    try {
      const res = await fetch("/api/trade", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: id, action: "CANCEL" })
      });
      if (res.ok) await fetchData();
    } catch (e) {}
    finally { setActionLoading(null); }
  };

  const handleCreateTrade = async () => {
    if (!mySelectedWorm || !theirSelectedWorm || !selectedPlayer) {
      setCreateError("Оберіть гравця, свого черв'яка і черв'яка від гравця");
      return;
    }
    setCreateLoading(true);
    setCreateError("");
    try {
      const res = await fetch("/api/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offeredWormId: mySelectedWorm,
          requestedWormId: theirSelectedWorm,
          receiverId: selectedPlayer.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMySelectedWorm("");
        setTheirSelectedWorm("");
        setSelectedPlayer(null);
        setTheirWorms([]);
        await fetchData();
        setTab("outgoing");
      } else {
        setCreateError(data.message || "Помилка створення трейду");
      }
    } catch (e) {
      setCreateError("Помилка при відправці трейду");
    } finally {
      setCreateLoading(false);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; color: string }> = {
      PENDING: { label: "⏳ Очікує", color: "#ffb000" },
      ACCEPTED: { label: "✅ Прийнято", color: "#00ff88" },
      REJECTED: { label: "❌ Відхилено", color: "#ff3333" },
      CANCELLED: { label: "🚫 Скасовано", color: "#888" },
    };
    const s = map[status] || { label: status, color: "#888" };
    return (
      <span style={{ background: s.color + "22", color: s.color, border: `1px solid ${s.color}66`, padding: "2px 10px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold" }}>
        {s.label}
      </span>
    );
  };

  return (
    <div className="container">
      {/* Заголовок */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ color: "var(--primary)", margin: 0 }}>🔄 Трейд-Центр</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0" }}>Обмінюйтесь черв'яками напряму з іншими гравцями P2P</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button className={`btn ${tab === "incoming" ? "" : "btn-secondary"}`} onClick={() => setTab("incoming")} style={{ position: "relative" }}>
            📥 Вхідні
            {incoming.length > 0 && (
              <span style={{
                position: "absolute", top: "-8px", right: "-8px",
                background: "#ff3333", color: "#fff", borderRadius: "50%",
                width: "20px", height: "20px", fontSize: "0.75rem", fontWeight: "bold",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 0 8px #ff3333"
              }}>{incoming.length}</span>
            )}
          </button>
          <button className={`btn ${tab === "outgoing" ? "" : "btn-secondary"}`} onClick={() => setTab("outgoing")}>
            📤 Вихідні {outgoing.length > 0 && `(${outgoing.length})`}
          </button>
          <button className={`btn ${tab === "create" ? "" : "btn-secondary"}`} onClick={() => setTab("create")}>
            ➕ Новий Трейд
          </button>
        </div>
      </div>

      {loading ? (
        <WormLoader text="Завантаження трейд-центру..." />
      ) : (
        <>
          {/* === ВХІДНІ ТРЕЙДИ === */}
          {tab === "incoming" && (
            <div>
              {incoming.length === 0 ? (
                <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📭</div>
                  <p>Вхідних пропозицій немає. Попросіть гравців надіслати трейди!</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {incoming.map(offer => (
                    <div key={offer.id} className="glass-panel" style={{ padding: "1.5rem", border: "2px solid var(--primary)", position: "relative" }}>
                      <div style={{ position: "absolute", top: "1rem", right: "1rem" }}>
                        <span style={{ background: "#0070ff22", color: "var(--primary)", border: "1px solid var(--primary)", padding: "3px 10px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold" }}>
                          🆕 Нова Пропозиція
                        </span>
                      </div>

                      <p style={{ margin: "0 0 4px", fontSize: "0.9rem", color: "var(--text-muted)" }}>
                        Запит від гравця:
                      </p>
                      <h3 style={{ margin: "0 0 1rem", color: "var(--primary)" }}>
                        👤 {offer.sender?.username || "Невідомий"}
                      </h3>

                      {/* Візуалізатор обміну */}
                      <TradeVisualizer
                        offered={offer.offeredWorm}
                        requested={offer.requestedWorm}
                        direction="incoming"
                      />

                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center", margin: "0 0 1rem" }}>
                        {offer.sender?.username} пропонує <b style={{ color: RarityColors[offer.offeredWorm.rarity as Rarity] }}>{offer.offeredWorm.name}</b> натомість отримує вашого <b style={{ color: RarityColors[offer.requestedWorm.rarity as Rarity] }}>{offer.requestedWorm.name}</b>
                      </p>

                      <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
                        <button
                          className="btn"
                          onClick={() => handleAction(offer.id, "ACCEPT")}
                          disabled={actionLoading === offer.id + "ACCEPT"}
                          style={{ padding: "10px 24px", background: "rgba(0,255,136,0.1)", borderColor: "#00ff88", color: "#00ff88" }}
                        >
                          {actionLoading === offer.id + "ACCEPT" ? "⏳..." : "✅ Прийняти Обмін"}
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleAction(offer.id, "REJECT")}
                          disabled={actionLoading === offer.id + "REJECT"}
                          style={{ padding: "10px 24px", borderColor: "#ff3333", color: "#ff3333" }}
                        >
                          {actionLoading === offer.id + "REJECT" ? "⏳..." : "❌ Відхилити"}
                        </button>
                      </div>
                      {/* Приватний чат конкретного трейду */}
                      <TradeChatBox tradeOfferId={offer.id} offerStatus={offer.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === ВИХІДНІ ТРЕЙДИ === */}
          {tab === "outgoing" && (
            <div>
              {outgoing.length === 0 ? (
                <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📤</div>
                  <p>Ви ще не надіслали жодного трейду. Натисніть "➕ Новий Трейд"!</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {outgoing.map(offer => (
                    <div key={offer.id} className="glass-panel" style={{ padding: "1.5rem", border: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                        <div>
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>Пропозиція для:</p>
                          <h3 style={{ margin: 0, color: "var(--primary)" }}>👤 {offer.receiver?.username}</h3>
                        </div>
                        {statusBadge(offer.status)}
                      </div>

                      <TradeVisualizer
                        offered={offer.offeredWorm}
                        requested={offer.requestedWorm}
                        direction="outgoing"
                      />

                      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", textAlign: "center", margin: "0 0 1rem" }}>
                        Ви пропонуєте <b style={{ color: RarityColors[offer.offeredWorm.rarity as Rarity] }}>{offer.offeredWorm.name}</b> і хочете отримати <b style={{ color: RarityColors[offer.requestedWorm.rarity as Rarity] }}>{offer.requestedWorm.name}</b>
                      </p>

                      {offer.status === "PENDING" && (
                        <div style={{ textAlign: "center" }}>
                          <button
                            className="btn btn-secondary"
                            onClick={() => handleCancel(offer.id)}
                            disabled={actionLoading === offer.id + "CANCEL"}
                            style={{ borderColor: "#888", color: "#888" }}
                          >
                            {actionLoading === offer.id + "CANCEL" ? "⏳..." : "🚫 Скасувати Пропозицію"}
                          </button>
                        </div>
                      )}
                      {/* Приватний чат конкретного трейду */}
                      <TradeChatBox tradeOfferId={offer.id} offerStatus={offer.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === НОВИЙ ТРЕЙД === */}
          {tab === "create" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {/* Крок 1: Обери гравця */}
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1rem", color: "var(--primary)" }}>① Оберіть гравця для обміну</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem" }}>
                  {players.map((p: any) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPlayer(p);
                        setTheirSelectedWorm("");
                        fetchTheirWorms(p.id);
                      }}
                      className={selectedPlayer?.id === p.id ? "btn" : "btn btn-secondary"}
                      style={{ padding: "6px 16px", fontSize: "0.85rem" }}
                    >
                      👤 {p.username}
                    </button>
                  ))}
                </div>
              </div>

              {/* Крок 2: Оберіть свого черв'яка */}
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1rem", color: "var(--primary)" }}>② Оберіть черв'яка, якого Ви даєте</h3>
                {myWorms.length === 0 ? (
                  <p style={{ color: "var(--text-muted)" }}>У вас немає черв'яків для трейду</p>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
                    {myWorms.map(w => (
                      <div
                        key={w.id}
                        onClick={() => setMySelectedWorm(mySelectedWorm === w.id ? "" : w.id)}
                        style={{
                          cursor: "pointer",
                          transform: mySelectedWorm === w.id ? "scale(1.04)" : "scale(1)",
                          outline: mySelectedWorm === w.id ? `3px solid ${RarityColors[w.rarity as Rarity]}` : "none",
                          outlineOffset: "4px",
                          borderRadius: "12px",
                          transition: "all 0.2s"
                        }}
                      >
                        <MiniWormCard worm={w} dimmed={mySelectedWorm !== "" && mySelectedWorm !== w.id} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Крок 3: Оберіть черв'яка від гравця */}
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1rem", color: "var(--primary)" }}>③ Оберіть черв'яка, якого Ви хочете отримати від {selectedPlayer?.username || "гравця"}</h3>
                {!selectedPlayer ? (
                  <p style={{ color: "var(--text-muted)" }}>Спочатку оберіть гравця на кроці ①</p>
                ) : theirWorms.length === 0 ? (
                  <p style={{ color: "var(--text-muted)" }}>У цього гравця немає черв'яків</p>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
                    {theirWorms.map(w => (
                      <div
                        key={w.id}
                        onClick={() => setTheirSelectedWorm(theirSelectedWorm === w.id ? "" : w.id)}
                        style={{
                          cursor: "pointer",
                          transform: theirSelectedWorm === w.id ? "scale(1.04)" : "scale(1)",
                          outline: theirSelectedWorm === w.id ? `3px solid ${RarityColors[w.rarity as Rarity]}` : "none",
                          outlineOffset: "4px",
                          borderRadius: "12px",
                          transition: "all 0.2s"
                        }}
                      >
                        <MiniWormCard worm={w} dimmed={theirSelectedWorm !== "" && theirSelectedWorm !== w.id} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Фінальний Прев'ю та Кнопка Відправки */}
              {mySelectedWorm && theirSelectedWorm && selectedPlayer && (() => {
                const myW = myWorms.find(w => w.id === mySelectedWorm);
                const theirW = theirWorms.find(w => w.id === theirSelectedWorm);
                if (!myW || !theirW) return null;
                return (
                  <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--primary)" }}>
                    <h3 style={{ margin: "0 0 1rem", textAlign: "center" }}>④ Перевірте та надішліть пропозицію</h3>
                    <TradeVisualizer offered={myW} requested={theirW} direction="outgoing" />
                    <p style={{ textAlign: "center", fontSize: "0.9rem", color: "var(--text-muted)", margin: "0 0 1.5rem" }}>
                      Ви надсилаєте <b style={{ color: RarityColors[myW.rarity as Rarity] }}>{myW.name}</b> гравцю <b>{selectedPlayer.username}</b> і натомість хочете отримати <b style={{ color: RarityColors[theirW.rarity as Rarity] }}>{theirW.name}</b>
                    </p>
                    {createError && (
                      <p style={{ color: "#ff3333", textAlign: "center", marginBottom: "1rem" }}>⚠️ {createError}</p>
                    )}
                    <div style={{ textAlign: "center" }}>
                      <button className="btn" onClick={handleCreateTrade} disabled={createLoading} style={{ padding: "12px 32px", fontSize: "1rem" }}>
                        {createLoading ? "⏳ Надсилаємо..." : "🤝 Надіслати Пропозицію Обміну"}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </>
      )}
    </div>
  );
}
