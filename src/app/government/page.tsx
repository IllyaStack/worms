"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function GovernmentPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"president" | "elections" | "decrees" | "laws">("president");
  const [votingCandidateId, setVotingCandidateId] = useState<string | null>(null);
  const [votingDecreeId, setVotingDecreeId] = useState<string | null>(null);
  const [lobbying, setLobbying] = useState(false);

  const fetchGovData = async () => {
    try {
      const res = await fetch("/api/government");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchGovData();
    const interval = setInterval(fetchGovData, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleVoteCandidate = async (candidateId: string) => {
    setVotingCandidateId(candidateId);
    try {
      const res = await fetch("/api/government", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VOTE_ELECTION", candidateId })
      });
      const d = await res.json();
      alert(d.message);
      fetchGovData();
    } catch {
      alert("Помилка під час голосування");
    } finally {
      setVotingCandidateId(null);
    }
  };

  const handleVoteVeto = async (decreeId: string, voteType: "VETO" | "SUPPORT") => {
    setVotingDecreeId(decreeId + voteType);
    try {
      const res = await fetch("/api/government", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "VOTE_VETO", decreeId, voteType })
      });
      const d = await res.json();
      alert(d.message);
      fetchGovData();
    } catch {
      alert("Помилка голосування");
    } finally {
      setVotingDecreeId(null);
    }
  };

  const handleLobbyDecree = async () => {
    setLobbying(true);
    try {
      const res = await fetch("/api/government", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOBBY_DECREE" })
      });
      const d = await res.json();
      alert(d.message);
      fetchGovData();
    } catch {
      alert("Помилка лобіювання");
    } finally {
      setLobbying(false);
    }
  };

  const gov = data?.government;
  const candidates: any[] = data?.candidates || [];
  const activeDecrees: any[] = data?.activeDecrees || [];
  const historyDecrees: any[] = data?.allDecreesHistory || [];
  const myVote = data?.myPresidentVote;

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      {/* Заголовок */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ color: "#000000", margin: 0, fontSize: "1.85rem", fontWeight: "900" }}>
          🏛️ Уряд & Президентський Декретний Офіс
        </h1>
        <p style={{ color: "#334155", marginTop: "4px", fontSize: "0.95rem", fontWeight: "600" }}>
          Політична система Країни Черв'яків: 24-годинні вибори AI-Президентів, Укази Уряду та Демократичний Референдум (Голоси ЗА / ПРОТИ).
        </p>
      </div>

      {/* Вкладки */}
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "1.8rem" }}>
        <button className={`btn ${tab === "president" ? "" : "btn-secondary"}`} onClick={() => setTab("president")} style={{ fontWeight: "900" }}>
          👑 Чинний Президент & Уряд
        </button>
        <button className={`btn ${tab === "elections" ? "" : "btn-secondary"}`} onClick={() => setTab("elections")} style={{ fontWeight: "900", position: "relative" }}>
          🗳️ 24h Вибори Президента {myVote && "✅"}
        </button>
        <button className={`btn ${tab === "decrees" ? "" : "btn-secondary"}`} onClick={() => setTab("decrees")} style={{ fontWeight: "900" }}>
          📜 Укази (Голоси ЗА / ПРОТИ) ({activeDecrees.length})
        </button>
        <button className={`btn ${tab === "laws" ? "" : "btn-secondary"}`} onClick={() => setTab("laws")} style={{ fontWeight: "900" }}>
          📖 Книга Законів & Архів
        </button>
      </div>

      {loading ? (
        <WormLoader text="Завантаження даних Державного Реєстру та Виборчого Комітету..." />
      ) : (
        <>
          {/* === 👑 ВКЛАДКА 1: ЧИННИЙ ПРЕЗИДЕНТ ТА ДІЮЧИЙ КАБІНЕТ === */}
          {tab === "president" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "20px" }}>
                <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{
                    width: "90px", height: "90px", borderRadius: "50%", background: "#f0f9ff",
                    border: "3px solid #0070ff", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "3rem", boxShadow: "0 0 20px rgba(0,112,255,0.2)"
                  }}>
                    {gov?.presidentAvatar || "🎩"}
                  </div>

                  <div style={{ flex: 1, minWidth: "260px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <h2 style={{ margin: 0, color: "#000000", fontWeight: "900" }}>{gov?.presidentName}</h2>
                      <span style={{ background: "#0070ff", color: "#fff", padding: "3px 10px", borderRadius: "10px", fontSize: "0.8rem", fontWeight: "bold" }}>
                        {gov?.doctrineTitle}
                      </span>
                    </div>

                    <p style={{ margin: "8px 0 0", color: "#475569", fontSize: "0.95rem", fontWeight: "600", lineHeight: "1.4" }}>
                      💬 <b>Маніфест:</b> "{gov?.manifesto}"
                    </p>
                  </div>
                </div>

                <hr style={{ border: 0, borderTop: "1px solid #e2e8f0", margin: "1.5rem 0" }} />

                {/* Рейтинг Схвалення & Таймер Каденції */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.2rem" }}>
                  <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.82rem", color: "#64748b", fontWeight: "bold" }}>📈 Індекс Схвалення Гравцями</div>
                    <div style={{ fontSize: "1.6rem", fontWeight: "900", color: gov?.approvalRating > 50 ? "#047857" : "#be123c" }}>
                      {gov?.approvalRating?.toFixed(1)}%
                    </div>
                    <div style={{ width: "100%", height: "8px", background: "#e2e8f0", borderRadius: "4px", overflow: "hidden", marginTop: "6px" }}>
                      <div style={{ width: `${gov?.approvalRating}%`, height: "100%", background: gov?.approvalRating > 50 ? "#00cc88" : "#ff3333" }} />
                    </div>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.82rem", color: "#64748b", fontWeight: "bold" }}>⏳ Термін Каденції Президентства</div>
                    <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                      Кінцевий термін: {new Date(gov?.electionEndsAt).toLocaleTimeString()} (24h)
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "#0369a1", fontWeight: "bold" }}>
                      🗳️ Голосування за наступного Президента у вкладці "24h Вибори"
                    </span>
                  </div>
                </div>

                {/* 💼 ДІЮЧИЙ КАБІНЕТ МІНІСТРІВ */}
                <h3 style={{ color: "#000000", fontWeight: "900", margin: "1.5rem 0 1rem" }}>💼 Діючий Кабінет Міністрів</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem" }}>
                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>📊 Міністр Фінансів</div>
                    <div style={{ fontSize: "1rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                      {gov?.financeMinister || "Олексій Бурильник 📊"}
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#047857", fontWeight: "bold" }}>🟢 Довіра уряду: 78%</span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🛡️ Міністр Оборони</div>
                    <div style={{ fontSize: "1rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                      {gov?.defenseMinister || "Генерал Кротів 🛡️"}
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#047857", fontWeight: "bold" }}>🟢 Довіра уряду: 84%</span>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🌍 Міністр Закордонних Справ</div>
                    <div style={{ fontSize: "1rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                      {gov?.foreignMinister || "Дмитро Дипломат 🌍"}
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#047857", fontWeight: "bold" }}>🟢 Довіра уряду: 91%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === 🗳️ ВКЛАДКА 2: 24h ВИБОРИ ПРЕЗИДЕНТА === */}
          {tab === "elections" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 0.4rem", color: "#000000", fontWeight: "900" }}>🗳️ 24-Годинні Всенародні Вибори Президента</h3>
                <p style={{ fontSize: "0.9rem", color: "#475569", margin: "0 0 1rem", fontWeight: "600" }}>
                  Нижче виставлені 4 випадкові кандидати з різними ідеологіями. Ви можете проголосувати **ЗА будь-якого з кандидатів**! Кандидат з найбільшою кількістю голосів стане новим Президентом.
                </p>

                {myVote && (
                  <div style={{ background: "#e6fff5", border: "1px solid #00cc88", padding: "10px", borderRadius: "10px", color: "#047857", fontWeight: "bold", textAlign: "center" }}>
                    ✅ Ваш голос успішно віддано! (Голосувати можна 1 раз на 24h).
                  </div>
                )}
              </div>

              {/* Картки AI Кандидатів */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.2rem" }}>
                {candidates.map((c: any) => (
                  <div key={c.id} className="glass-panel" style={{
                    padding: "1.5rem", background: "#ffffff",
                    border: myVote?.candidateId === c.id ? "3px solid #00cc88" : "2px solid #cbd5e1",
                    borderRadius: "18px"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.8rem" }}>
                      <div style={{ fontSize: "2.5rem", background: "#f1f5f9", padding: "8px", borderRadius: "50%" }}>{c.avatar}</div>
                      <div>
                        <h4 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "1.1rem" }}>{c.name}</h4>
                        <span style={{ fontSize: "0.78rem", background: "#e0f2fe", color: "#0369a1", padding: "2px 6px", borderRadius: "6px", fontWeight: "bold" }}>
                          {c.doctrineTitle}
                        </span>
                      </div>
                    </div>

                    <p style={{ fontSize: "0.85rem", color: "#334155", fontWeight: "600", margin: "0 0 1rem", minHeight: "50px", lineHeight: "1.4" }}>
                      📜 <b>Програма:</b> "{c.manifesto}"
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
                      <b style={{ color: "#000000", fontSize: "0.95rem" }}>🗳️ Голосів: {c.votesCount}</b>
                      <button
                        onClick={() => handleVoteCandidate(c.id)}
                        disabled={!!myVote || votingCandidateId === c.id}
                        className="btn"
                        style={{
                          padding: "8px 18px", fontSize: "0.85rem", fontWeight: "bold",
                          background: myVote?.candidateId === c.id ? "#00cc88" : "#0070ff", color: "#fff"
                        }}
                      >
                        {myVote?.candidateId === c.id ? "✅ Ваш Вибір (ЗА)" : votingCandidateId === c.id ? "⏳..." : "🗳️ Проголосувати ЗА"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === 📜 ВКЛАДКА 3: УКАЗИ ТА ГОЛОСУВАННЯ ЗА / ПРОТИ (ВЕТО) === */}
          {tab === "decrees" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #ffb000", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 0.4rem", color: "#000000", fontWeight: "900" }}>📜 Укази Уряду та Демократичний Референдум (Голоси ЗА / ПРОТИ)</h3>
                <p style={{ fontSize: "0.9rem", color: "#475569", margin: "0 0 1rem", fontWeight: "600" }}>
                  Ви можете голосувати **ЗА підтримання Указу** або **ПРОТИ (за Демократичне ВЕТО)**! Якщо понад 50% гравців проголосують ПРОТИ — указ буде миттєво анульовано!
                </p>

                <button onClick={handleLobbyDecree} disabled={lobbying} className="btn" style={{ background: "#a000ff", color: "#fff", fontWeight: "bold" }}>
                  {lobbying ? "⏳..." : "💼 Лобіювати Уряд (5,000 Dirt з Казни Коаліції)"}
                </button>
              </div>

              {/* Перелік Активних Указів */}
              {activeDecrees.length === 0 ? (
                <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
                  Наразі немає активних указів. Уряд готує нові законопроекти!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
                  {activeDecrees.map((d: any) => (
                    <div key={d.id} className="glass-panel" style={{
                      padding: "1.5rem", background: "#ffffff",
                      border: d.isVetoed ? "2px solid #ff3333" : "2px solid #00cc88",
                      borderRadius: "18px"
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                        <h4 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "1.15rem" }}>{d.title}</h4>
                        {d.isVetoed ? (
                          <span style={{ background: "#ffe4e6", color: "#be123c", padding: "3px 10px", borderRadius: "10px", fontWeight: "900", fontSize: "0.85rem" }}>
                            🚫 ВЕТОВАНО І СКАСОВАНО
                          </span>
                        ) : (
                          <span style={{ background: "#dcfce7", color: "#15803d", padding: "3px 10px", borderRadius: "10px", fontWeight: "900", fontSize: "0.85rem" }}>
                            ✅ ЧИННИЙ УКАЗ
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: "0.9rem", color: "#334155", fontWeight: "600", margin: "0 0 1rem", lineHeight: "1.4" }}>
                        {d.description}
                      </p>

                      {/* Шкала голосів за ВЕТО */}
                      <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", fontWeight: "bold", color: "#000", marginBottom: "4px" }}>
                          <span>Прогрес Демократичного ВЕТО (Голоси ПРОТИ):</span>
                          <span>{d.vetoVotesCount} з {d.totalPlayers} гравців ({d.vetoPercentage}%)</span>
                        </div>
                        <div style={{ width: "100%", height: "10px", background: "#e2e8f0", borderRadius: "5px", overflow: "hidden" }}>
                          <div style={{ width: `${Math.min(100, d.vetoPercentage)}%`, height: "100%", background: "#ff3333" }} />
                        </div>
                      </div>

                      {/* Кнопки Голосування ЗА та ПРОТИ (ВЕТО) */}
                      {!d.isVetoed && (
                        <div style={{ marginTop: "1.2rem", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                          <button
                            onClick={() => handleVoteVeto(d.id, "SUPPORT")}
                            disabled={votingDecreeId === d.id + "SUPPORT" || d.myVote === "SUPPORT"}
                            className="btn"
                            style={{ background: d.myVote === "SUPPORT" ? "#047857" : "#00cc88", color: "#fff", fontWeight: "bold" }}
                          >
                            {d.myVote === "SUPPORT" ? "✅ Ви підтримали (ЗА)" : votingDecreeId === d.id + "SUPPORT" ? "⏳..." : "👍 Голосувати ЗА"}
                          </button>
                          <button
                            onClick={() => handleVoteVeto(d.id, "VETO")}
                            disabled={votingDecreeId === d.id + "VETO" || d.myVote === "VETO"}
                            className="btn"
                            style={{ background: d.myVote === "VETO" ? "#64748b" : "#ff3333", color: "#fff", fontWeight: "bold" }}
                          >
                            {d.myVote === "VETO" ? "🚫 Ви проголосували ПРОТИ (ВЕТО)" : votingDecreeId === d.id + "VETO" ? "⏳..." : "👎 Голосувати ПРОТИ (ВЕТО)"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === 📖 ВКЛАДКА 4: КНИГА ЗАКОНІВ ТА АРХІВ === */}
          {tab === "laws" && (
            <div>
              <h3 style={{ color: "#000000", fontWeight: "900", margin: "0 0 1rem" }}>📖 Книга Законів та Архів Рішень Уряду</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {historyDecrees.map((h: any) => (
                  <div key={h.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                      <b style={{ color: "#000000", fontSize: "1rem" }}>{h.title}</b>
                      <span style={{ fontSize: "0.78rem", color: "#64748b" }}>{new Date(h.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569" }}>{h.description}</p>
                    <div style={{ fontSize: "0.78rem", color: h.isVetoed ? "#be123c" : "#047857", fontWeight: "bold", marginTop: "6px" }}>
                      Статус: {h.isVetoed ? "🚫 Заблоковано Референдумом ВЕТО" : "📜 Прийнято і виконано"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
