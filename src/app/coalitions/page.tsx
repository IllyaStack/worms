"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import WormLoader from "@/components/WormLoader";

export default function CoalitionsPage() {
  const [coalitions, setCoalitions] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [depositAmount, setDepositAmount] = useState(500);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id;

  const fetchCoalitions = async () => {
    try {
      const res = await fetch("/api/coalitions");
      if (res.ok) setCoalitions(await res.json());
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchCoalitions();
    const interval = setInterval(fetchCoalitions, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleCreate = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setActionLoading("CREATE");
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE", name, description })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Коаліцію успішно створено!");
        setName("");
        setDescription("");
        fetchCoalitions();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка створення");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestJoin = async (coalitionId: string) => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setActionLoading(`REQ_${coalitionId}`);
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REQUEST_JOIN", coalitionId })
      });
      const data = await res.json();
      if (res.ok) {
        alert("✅ " + data.message);
        fetchCoalitions();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка відправки запиту");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestAction = async (requestId: string, accept: boolean) => {
    setActionLoading(`REQ_ACT_${requestId}`);
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: accept ? "ACCEPT_REQUEST" : "REJECT_REQUEST",
          requestId
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchCoalitions();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка обробки");
    } finally {
      setActionLoading(null);
    }
  };

  const handleLeave = async () => {
    if (!confirm("Ви впевнені, що хочете покинути коаліцію?")) return;
    setActionLoading("LEAVE");
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LEAVE" })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchCoalitions();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка");
    } finally {
      setActionLoading(null);
    }
  };

  const handleKick = async (targetUserId: string) => {
    if (!confirm("Видати виключення даному учаснику?")) return;
    setActionLoading(`KICK_${targetUserId}`);
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "KICK", targetUserId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchCoalitions();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeposit = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setActionLoading("DEPOSIT");
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DEPOSIT", depositAmount })
      });
      const data = await res.json();
      if (res.ok) {
        alert("✅ " + data.message);
        fetchCoalitions();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch {
      alert("Помилка поповнення");
    } finally {
      setActionLoading(null);
    }
  };

  const myCoalition = coalitions.find(c => c.members.some((m: any) => m.id === currentUserId));

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1000px", margin: "0 auto", padding: "1rem" }}>
      <h2>🛡️ Коаліції та Альянси Гравців</h2>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
        Об'єднуйтесь у союзи з власним лідером, подавайте запити на вступ та спілкуйтесь у приватних коаліційних чатах!
      </p>

      {/* Форма створення коаліції (якщо не в коаліції) */}
      {!myCoalition && (
        <div className="glass-panel" style={{ padding: "1.5rem", marginTop: "1.5rem", border: "1px dashed var(--primary)" }}>
          <h3 style={{ margin: "0 0 0.5rem" }}>🏗️ Заснувати нову Коаліцію</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>
            Ви станете лідером коаліції і зможете розглядати запити на вступ від інших гравців.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", maxWidth: "500px" }}>
            <input
              type="text"
              placeholder="Назва коаліції (напр. 'Альянс Попова')"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="text"
              placeholder="Опис цілей коаліції"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button className="btn" onClick={handleCreate} disabled={actionLoading === "CREATE" || !name.trim()}>
              {actionLoading === "CREATE" ? "⏳ Створення..." : "Створити Коаліцію"}
            </button>
          </div>
        </div>
      )}

      {/* Ваша Коаліція (панель керування) */}
      {myCoalition && (
        <div className="glass-panel" style={{ padding: "1.5rem", marginTop: "1.5rem", border: "2px solid var(--primary)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <span style={{ background: "var(--primary)", color: "#fff", padding: "2px 8px", borderRadius: "12px", fontSize: "0.75rem", fontWeight: "bold" }}>
                ВАША КОАЛІЦІЯ
              </span>
              <h2 style={{ margin: "6px 0 2px", color: "var(--primary)" }}>🛡️ {myCoalition.name}</h2>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
                👑 Лідер: <b>{myCoalition.leaderName}</b> {myCoalition.leaderId === currentUserId && "(Ви лідер)"}
              </p>
            </div>

            {myCoalition.leaderId !== currentUserId && (
              <button className="btn btn-secondary" onClick={handleLeave} disabled={actionLoading === "LEAVE"} style={{ borderColor: "#ff3333", color: "#ff3333", fontSize: "0.8rem" }}>
                🚪 Покинути Коаліцію
              </button>
            )}
          </div>

          {/* Панель Розгляду Запитів для Лідера */}
          {myCoalition.leaderId === currentUserId && (
            <div style={{ marginTop: "1.5rem", background: "rgba(0,112,255,0.06)", padding: "1rem", borderRadius: "10px", border: "1px solid var(--primary)" }}>
              <h4 style={{ margin: "0 0 0.8rem", color: "var(--primary)" }}>
                📩 Запити на вступ ({myCoalition.pendingRequests?.length || 0})
              </h4>
              {!myCoalition.pendingRequests || myCoalition.pendingRequests.length === 0 ? (
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>Немає очікуючих запитів на вступ.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {myCoalition.pendingRequests.map((req: any) => (
                    <div key={req.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "8px 12px", borderRadius: "8px" }}>
                      <span style={{ fontWeight: "bold", fontSize: "0.9rem" }}>👤 {req.username}</span>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button className="btn" onClick={() => handleRequestAction(req.id, true)} style={{ padding: "4px 10px", fontSize: "0.75rem", background: "rgba(0,255,136,0.1)", color: "#00ff88", borderColor: "#00ff88" }}>
                          ✅ Прийняти
                        </button>
                        <button className="btn btn-secondary" onClick={() => handleRequestAction(req.id, false)} style={{ padding: "4px 10px", fontSize: "0.75rem", color: "#ff3333", borderColor: "#ff3333" }}>
                          ❌ Відхилити
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Список Учасників */}
          <div style={{ marginTop: "1rem" }}>
            <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.9rem" }}>👥 Учасники коаліції:</h4>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {myCoalition.members.map((m: any) => (
                <span key={m.id} style={{
                  background: "rgba(0,0,0,0.05)", padding: "4px 10px", borderRadius: "16px", fontSize: "0.8rem",
                  display: "inline-flex", alignItems: "center", gap: "6px"
                }}>
                  👤 {m.username} {m.id === myCoalition.leaderId && "👑"}
                  {myCoalition.leaderId === currentUserId && m.id !== currentUserId && (
                    <button onClick={() => handleKick(m.id)} style={{ border: "none", background: "none", color: "#ff3333", cursor: "pointer", fontWeight: "bold", padding: 0, marginLeft: "4px" }}>
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Поповнення Казни */}
          <div style={{ display: "flex", gap: "0.8rem", alignItems: "center", marginTop: "1rem", flexWrap: "wrap" }}>
            <input
              type="number"
              placeholder="Сума в Казну"
              value={depositAmount}
              onChange={(e) => setDepositAmount(Number(e.target.value))}
              style={{ maxWidth: "160px" }}
            />
            <button className="btn btn-secondary" onClick={handleDeposit} disabled={actionLoading === "DEPOSIT"} style={{ fontSize: "0.85rem" }}>
              💰 Поповнити Казну
            </button>
          </div>
        </div>
      )}

      {/* Список Коаліцій */}
      <h3 style={{ marginTop: "2rem" }}>🏆 Рейтинг Коаліцій ({coalitions.length})</h3>

      {loading ? <WormLoader text="Завантаження коаліцій..." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem", marginTop: "1rem" }}>
          {coalitions.length === 0 ? (
            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
              Коаліцій ще не створено. Будьте першими!
            </div>
          ) : (
            coalitions.map((item, index) => {
              const isMember = item.members.some((m: any) => m.id === currentUserId);
              return (
                <div key={item.id} className="glass-panel" style={{ padding: "1.2rem", display: "flex", flexDirection: "column", gap: "1rem", border: isMember ? "2px solid var(--primary)" : undefined }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.8rem" }}>
                    <div>
                      <h3 style={{ margin: 0, color: "var(--primary)", fontSize: "1.2rem" }}>
                        #{index + 1} {item.name}
                      </h3>
                      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "4px" }}>
                        {item.description || "Без опису"} &nbsp;|&nbsp; 👑 Лідер: <b>{item.leaderName}</b>
                      </p>
                    </div>

                    {!isMember && !myCoalition && (
                      item.hasRequested ? (
                        <span style={{ background: "#ffb00022", color: "#ffb000", border: "1px solid #ffb000", padding: "4px 12px", borderRadius: "16px", fontSize: "0.8rem", fontWeight: "bold" }}>
                          ⏳ Запит надіслано
                        </span>
                      ) : (
                        <button
                          className="btn"
                          onClick={() => handleRequestJoin(item.id)}
                          disabled={actionLoading === `REQ_${item.id}`}
                          style={{ fontSize: "0.8rem", padding: "6px 14px" }}
                        >
                          {actionLoading === `REQ_${item.id}` ? "⏳..." : "📩 Надіслати Запит"}
                        </button>
                      )
                    )}
                  </div>

                  {/* Метрики Коаліції */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "0.8rem" }}>
                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Потужність Майнінгу</span>
                      <h4 style={{ margin: "2px 0 0", color: "#047857", fontSize: "1rem" }}>⚡ {item.totalPower} Dirt/хв</h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>🏰 Сектори ({item.sectorsCount})</span>
                      <h4 style={{ margin: "2px 0 0", color: "#0070ff", fontSize: "0.85rem", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                        {item.sectorsList && item.sectorsList.length > 0 ? item.sectorsList.map((s: any) => s.code).join(", ") : "Немає"}
                      </h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>⚔️ Армія ({item.totalWormsCount} черв'яків)</span>
                      <h4 style={{ margin: "2px 0 0", color: "#991b1b", fontSize: "0.85rem" }}>
                        {item.totalArmyAtk || 0} ATK | {item.totalArmyDef || 0} DEF
                      </h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>💰 Спільна Казна</span>
                      <h4 style={{ margin: "2px 0 0", color: "var(--primary)", fontSize: "1rem" }}>{Math.floor(item.treasury).toLocaleString()} Dirt</h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>💵 Капітал Гравців</span>
                      <h4 style={{ margin: "2px 0 0", color: "#000", fontSize: "0.95rem" }}>{(item.totalPlayerMoney || 0).toLocaleString()} Dirt</h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>🏛️ Вплив на Уряд</span>
                      <h4 style={{ margin: "2px 0 0", color: "#a000ff", fontSize: "0.95rem" }}>{(item.lobbyingPower || 0).toLocaleString()} Dirt</h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>🏦 Банки / 📰 Газети</span>
                      <h4 style={{ margin: "2px 0 0", color: "#000", fontSize: "0.85rem" }}>
                        🏦 {item.banksCount || 0} / 📰 {item.newspapersCount || 0}
                      </h4>
                    </div>

                    <div style={{ background: "rgba(0,0,0,0.03)", padding: "0.8rem", borderRadius: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>👥 Склад</span>
                      <h4 style={{ margin: "2px 0 0", fontSize: "0.95rem" }}>{item.memberCount} гравців</h4>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
