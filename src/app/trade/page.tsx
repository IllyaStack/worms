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
  const [tab, setTab] = useState<"forex" | "incoming" | "outgoing" | "create">("forex");

  // Стейт FOREX біржі
  const [forexData, setForexData] = useState<any>(null);
  const [tradeAmount, setTradeAmount] = useState<number>(100);
  const [foreignEconomies, setForeignEconomies] = useState<any[]>([]);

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
      const [tradeRes, myWormsRes, playersRes, forexRes, foreignRes] = await Promise.all([
        fetch("/api/trade"),
        fetch("/api/worms/my"),
        fetch("/api/users"),
        fetch("/api/trade/forex"),
        fetch("/api/foreign")
      ]);

      if (tradeRes.ok) {
        const data = await tradeRes.json();
        const newIncoming = data.incoming || [];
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
      if (forexRes.ok) setForexData(await forexRes.json());
      if (foreignRes.ok) {
        const fData = await foreignRes.json();
        setForeignEconomies(fData.economies || []);
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleForexTrade = async (action: "BUY_USD" | "SELL_USD" | "BUY_EUR" | "SELL_EUR") => {
    try {
      const res = await fetch("/api/trade/forex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, amount: tradeAmount })
      });
      const data = await res.json();
      alert(data.message);
      fetchData();
    } catch {
      alert("Помилка виконання валютної операції");
    }
  };

  const handleCompleteContract = async (contractId: string) => {
    try {
      const res = await fetch("/api/foreign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId })
      });
      const data = await res.json();
      alert(data.message);
      fetchData();
    } catch {
      alert("Помилка виконання контракту");
    }
  };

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
      if (res.ok) await fetchData();
      else alert((await res.json()).message || "Помилка");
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
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      {/* Заголовок */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ color: "#000000", margin: 0, fontWeight: "900", fontSize: "1.8rem" }}>💱 Валютна Біржа FOREX & P2P Трейд</h1>
          <p style={{ color: "#334155", margin: "4px 0 0", fontWeight: "600", fontSize: "0.95rem" }}>
            Торгуйте іноземною валютою (USD/EUR), виконуйте міжнародні контракти США та ЄС і обмінюйтесь черв'яками P2P.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button className={`btn ${tab === "forex" ? "" : "btn-secondary"}`} onClick={() => setTab("forex")} style={{ fontWeight: "bold" }}>
            💱 Біржа FOREX & Експорт
          </button>
          <button className={`btn ${tab === "incoming" ? "" : "btn-secondary"}`} onClick={() => setTab("incoming")} style={{ position: "relative", fontWeight: "bold" }}>
            📥 Вхідні {incoming.length > 0 && `(${incoming.length})`}
          </button>
          <button className={`btn ${tab === "outgoing" ? "" : "btn-secondary"}`} onClick={() => setTab("outgoing")} style={{ fontWeight: "bold" }}>
            📤 Вихідні {outgoing.length > 0 && `(${outgoing.length})`}
          </button>
          <button className={`btn ${tab === "create" ? "" : "btn-secondary"}`} onClick={() => setTab("create")} style={{ fontWeight: "bold" }}>
            ➕ Новий Трейд
          </button>
        </div>
      </div>

      {loading ? (
        <WormLoader text="Завантаження валютної біржі та трейд-центру..." />
      ) : (
        <>
          {/* === 💱 ВБЛАДКА FOREX ТА ЗОВНІШНІ КОНТРАКТИ === */}
          {tab === "forex" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {/* Показники Валютного Портфеля */}
              <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 1rem", color: "#000000", fontWeight: "900" }}>💵 Ваш Валютний Портфель & Поточні Курси</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem" }}>
                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>Курс USD / Dirt</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#0070ff" }}>💵 1 USD = {forexData?.usdRate?.toFixed(2)} Dirt</div>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>Курс EUR / Dirt</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#a000ff" }}>💶 1 EUR = {forexData?.eurRate?.toFixed(2)} Dirt</div>
                  </div>
                  <div style={{ background: "#e6fff5", padding: "12px 16px", borderRadius: "12px", border: "1px solid #00cc88" }}>
                    <div style={{ fontSize: "0.8rem", color: "#047857", fontWeight: "bold" }}>Ваші збереження</div>
                    <div style={{ fontSize: "0.95rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                      💵 ${(forexData?.user?.usdBalance || 0).toLocaleString()} USD | 💶 €{(forexData?.user?.eurBalance || 0).toLocaleString()} EUR
                    </div>
                  </div>
                </div>

                {/* Форма обміну FOREX */}
                <div style={{ marginTop: "1.5rem", background: "#f8fafc", padding: "1.2rem", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
                  <h4 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>💱 Швидка Торгівля Валютою</h4>
                  <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", marginBottom: "1rem" }}>
                    <label style={{ fontSize: "0.85rem", fontWeight: "900", color: "#000" }}>Сума валюти:</label>
                    <input
                      type="number"
                      value={tradeAmount}
                      onChange={e => setTradeAmount(Math.max(1, Number(e.target.value)))}
                      style={{ padding: "8px 14px", borderRadius: "10px", border: "1px solid #cbd5e1", fontWeight: "bold", width: "140px" }}
                    />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "10px" }}>
                    <button onClick={() => handleForexTrade("BUY_USD")} className="btn" style={{ background: "#0070ff", color: "#fff", fontWeight: "bold" }}>
                      📥 Купити USD за Dirt
                    </button>
                    <button onClick={() => handleForexTrade("SELL_USD")} className="btn" style={{ background: "#0284c7", color: "#fff", fontWeight: "bold" }}>
                      📤 Продати USD за Dirt
                    </button>
                    <button onClick={() => handleForexTrade("BUY_EUR")} className="btn" style={{ background: "#a000ff", color: "#fff", fontWeight: "bold" }}>
                      📥 Купити EUR за Dirt
                    </button>
                    <button onClick={() => handleForexTrade("SELL_EUR")} className="btn" style={{ background: "#7e22ce", color: "#fff", fontWeight: "bold" }}>
                      📤 Продати EUR за Dirt
                    </button>
                  </div>
                </div>
              </div>

              {/* 🌍 МІЖНАРОДНІ ЕКСПОРТНІ КОНТРАКТИ З США ТА ЄС */}
              <div>
                <h3 style={{ color: "#000000", fontWeight: "900", margin: "0 0 1rem" }}>🌍 Міжнародні Експортні Контракти США та ЄС</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.2rem" }}>
                  {foreignEconomies.flatMap(fe => fe.contracts || []).map((contract: any) => (
                    <div key={contract.id} className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                        <span style={{ fontSize: "0.8rem", background: "#e0f2fe", color: "#0369a1", padding: "3px 8px", borderRadius: "6px", fontWeight: "bold" }}>
                          {contract.foreignId === "US" ? "🗽 Сполучені Штати" : "🏰 Європейський Союз"}
                        </span>
                        <b style={{ color: "#047857", fontSize: "0.95rem" }}>
                          +{contract.rewardAmount} {contract.rewardCurrency}
                        </b>
                      </div>

                      <h4 style={{ margin: "0 0 0.4rem", color: "#000000", fontWeight: "900", fontSize: "1.1rem" }}>{contract.title}</h4>
                      <p style={{ fontSize: "0.85rem", color: "#475569", margin: "0 0 0.8rem", lineHeight: "1.4" }}>{contract.description}</p>

                      <div style={{ fontSize: "0.82rem", background: "#f8fafc", padding: "8px", borderRadius: "8px", marginBottom: "1rem", color: "#000", fontWeight: "bold" }}>
                        <div>⛏️ Вимоги Dirt: {contract.requiredDirt > 0 ? `${contract.requiredDirt.toLocaleString()} Dirt` : "Не потрібно"}</div>
                        {contract.requiredWormsCount > 0 && (
                          <div>🪱 Вимоги Бійців: {contract.requiredWormsCount} черв'яків ролі {contract.requiredRole || "будь-якої"}</div>
                        )}
                      </div>

                      <button
                        onClick={() => handleCompleteContract(contract.id)}
                        className="btn"
                        style={{ width: "100%", padding: "8px", background: "#00cc88", color: "#fff", fontWeight: "bold" }}
                      >
                        🚀 Виконати Експортний Контракт
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === ВХІДНІ ТРЕЙДИ === */}
          {tab === "incoming" && (
            <div>
              {incoming.length === 0 ? (
                <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📭</div>
                  <p>Вхідних пропозицій немає. Попросіть гравців надіслати трейди!</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {incoming.map(offer => (
                    <div key={offer.id} className="glass-panel" style={{ padding: "1.5rem", border: "2px solid var(--primary)", background: "#ffffff", borderRadius: "18px" }}>
                      <h3 style={{ margin: "0 0 1rem", color: "#000" }}>👤 Запит від гравця: {offer.sender?.username || "Невідомий"}</h3>
                      <TradeVisualizer offered={offer.offeredWorm} requested={offer.requestedWorm} direction="incoming" />
                      <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
                        <button className="btn" onClick={() => handleAction(offer.id, "ACCEPT")} style={{ padding: "10px 24px", background: "#00cc88", color: "#fff", fontWeight: "bold" }}>
                          ✅ Прийняти Обмін
                        </button>
                        <button className="btn btn-secondary" onClick={() => handleAction(offer.id, "REJECT")} style={{ padding: "10px 24px", borderColor: "#ff3333", color: "#ff3333" }}>
                          ❌ Відхилити
                        </button>
                      </div>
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
                <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📤</div>
                  <p>Ви ще не надіслали жодного трейду. Натисніть "➕ Новий Трейд"!</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  {outgoing.map(offer => (
                    <div key={offer.id} className="glass-panel" style={{ padding: "1.5rem", border: "1px solid #cbd5e1", background: "#ffffff", borderRadius: "18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                        <h3 style={{ margin: 0, color: "#000" }}>👤 Пропозиція для: {offer.receiver?.username}</h3>
                        {statusBadge(offer.status)}
                      </div>
                      <TradeVisualizer offered={offer.offeredWorm} requested={offer.requestedWorm} direction="outgoing" />
                      {offer.status === "PENDING" && (
                        <div style={{ textAlign: "center" }}>
                          <button className="btn btn-secondary" onClick={() => handleCancel(offer.id)}>🚫 Скасувати Пропозицію</button>
                        </div>
                      )}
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
              <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 1rem", color: "#000" }}>① Оберіть гравця для обміну</h3>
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
                      style={{ padding: "6px 16px", fontSize: "0.85rem", fontWeight: "bold" }}
                    >
                      👤 {p.username}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 1rem", color: "#000" }}>② Оберіть черв'яка, якого Ви даєте</h3>
                {myWorms.length === 0 ? (
                  <p style={{ color: "#64748b" }}>У вас немає черв'яків для трейду</p>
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

              <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 1rem", color: "#000" }}>③ Оберіть черв'яка, якого Ви хочете отримати від {selectedPlayer?.username || "гравця"}</h3>
                {!selectedPlayer ? (
                  <p style={{ color: "#64748b" }}>Спочатку оберіть гравця на кроці ①</p>
                ) : theirWorms.length === 0 ? (
                  <p style={{ color: "#64748b" }}>У цього гравця немає черв'яків</p>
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

              {mySelectedWorm && theirSelectedWorm && selectedPlayer && (() => {
                const myW = myWorms.find(w => w.id === mySelectedWorm);
                const theirW = theirWorms.find(w => w.id === theirSelectedWorm);
                if (!myW || !theirW) return null;
                return (
                  <div className="glass-panel" style={{ padding: "2rem", border: "2px solid #00cc88", background: "#ffffff", borderRadius: "18px" }}>
                    <h3 style={{ margin: "0 0 1rem", textAlign: "center", color: "#000" }}>④ Перевірте та надішліть пропозицію</h3>
                    <TradeVisualizer offered={myW} requested={theirW} direction="outgoing" />
                    {createError && <p style={{ color: "#ff3333", textAlign: "center" }}>⚠️ {createError}</p>}
                    <div style={{ textAlign: "center" }}>
                      <button className="btn" onClick={handleCreateTrade} disabled={createLoading} style={{ padding: "12px 32px", fontSize: "1rem", background: "#00cc88", color: "#fff", fontWeight: "bold" }}>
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
