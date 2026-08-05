"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import WormLoader from "@/components/WormLoader";

export default function ParliamentPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<any>(null);
  const [petitionsData, setPetitionsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"COMPOSITION" | "BILLS" | "PETITIONS" | "IMPEACHMENT">("COMPOSITION");

  // Petition modal state
  const [showPetitionModal, setShowPetitionModal] = useState(false);
  const [petitionTitle, setPetitionTitle] = useState("");
  const [petitionDesc, setPetitionDesc] = useState("");
  const [petitionTarget, setPetitionTarget] = useState("LAW");

  const fetchData = async () => {
    try {
      const [parlRes, petRes] = await Promise.all([
        fetch("/api/parliament").catch(() => null),
        fetch("/api/petitions").catch(() => null)
      ]);
      
      if (parlRes && parlRes.ok) {
        const json = await parlRes.json();
        setData(json);
      }
      if (petRes && petRes.ok) {
        const json = await petRes.json();
        setPetitionsData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (endpoint: string, payload: any, actionKey: string) => {
    setActionLoading(actionKey);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (res.ok) {
        alert(result.message || "Дію успішно виконано");
        fetchData();
        if (payload.action === "CREATE_PETITION") {
          setShowPetitionModal(false);
          setPetitionTitle("");
          setPetitionDesc("");
        }
      } else {
        alert("⚠️ " + (result.error || result.message || "Помилка виконання"));
      }
    } catch {
      alert("Помилка з'єднання");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <WormLoader text="Завантаження Парламенту..." />;

  // Destructure data
  const coalitions = data?.coalitions || [];
  const bills = data?.bills || [];
  const billHistory = data?.billHistory || [];
  const parliamentStats = data?.stats || { totalSeats: 450, quorum: 226 };
  const impeachment = data?.impeachment;
  const gov = data?.government;
  const petitions = petitionsData?.petitions || [];

  const user = session?.user as any;
  const isCoalitionLeader = user?.role === "COALITION_LEADER" || user?.isCoalitionLeader;
  const isPresident = user?.role === "PRESIDENT" || user?.isPresident;

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      
      {/* 🔙 Навігація */}
      <div style={{ marginBottom: "1rem" }}>
        <Link href="/government" style={{ color: "#8b5cf6", textDecoration: "none", fontWeight: "bold", display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <span>←</span> Повернутись до Уряду
        </Link>
      </div>

      {/* 🏛️ ШАПКА ПАРЛАМЕНТУ */}
      <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", border: "2px solid #8b5cf6", borderRadius: "20px", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            width: "90px", height: "90px", borderRadius: "50%", background: "#f5f3ff",
            border: "3px solid #8b5cf6", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "3.5rem", boxShadow: "0 0 25px rgba(139,92,246,0.25)"
          }}>
            🏛️
          </div>

          <div style={{ flex: 1, minWidth: "280px" }}>
            <h1 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "2rem" }}>Парламент Республіки</h1>
            <p style={{ margin: "6px 0 0", color: "#6d28d9", fontWeight: "800", fontSize: "1.05rem" }}>
              Законодавчий орган влади. Місце створення законів та контролю.
            </p>
            <div style={{ display: "flex", gap: "15px", marginTop: "10px", flexWrap: "wrap" }}>
              <span style={{ background: "#f3e8ff", color: "#7e22ce", padding: "4px 12px", borderRadius: "12px", fontSize: "0.85rem", fontWeight: "bold", border: "1px solid #d8b4fe" }}>
                Усього мандатів: {parliamentStats.totalSeats}
              </span>
              <span style={{ background: "#f3e8ff", color: "#7e22ce", padding: "4px 12px", borderRadius: "12px", fontSize: "0.85rem", fontWeight: "bold", border: "1px solid #d8b4fe" }}>
                Кворум для рішень: {parliamentStats.quorum}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 📌 НАВІГАЦІЙНІ ВКЛАДКИ */}
      <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "1.5rem" }}>
        {[
          { id: "COMPOSITION", label: `🏛️ Склад Ради (${coalitions.length})` },
          { id: "BILLS", label: `📋 Законопроєкти (${bills.length})` },
          { id: "PETITIONS", label: `📣 Петиції (${petitions.length})` },
          { id: "IMPEACHMENT", label: `⚖️ Імпічмент` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className="btn"
            style={{
              background: activeTab === tab.id ? "#8b5cf6" : "#ffffff",
              color: activeTab === tab.id ? "#ffffff" : "#334155",
              border: "1px solid #cbd5e1",
              fontWeight: "900",
              fontSize: "0.9rem",
              padding: "10px 18px",
              whiteSpace: "nowrap",
              transition: "all 0.2s ease"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ------------------- TAB 1: СКЛАД РАДИ ------------------- */}
      {activeTab === "COMPOSITION" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", animation: "fadeIn 0.3s ease" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>🏛️ Розподіл Мандатів Коаліцій</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Коаліції отримують мандати відповідно до кількості учасників та їхнього рейтингу. Коаліція з найбільшою кількістю мандатів обирає Спікера.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.2rem", marginTop: "1rem" }}>
            {coalitions.length === 0 ? (
              <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b", gridColumn: "1 / -1" }}>
                Жодної коаліції ще не сформовано у Парламенті.
              </div>
            ) : (
              coalitions.map((coalition: any) => (
                <div key={coalition.id} className="glass-panel" style={{ 
                  padding: "1.2rem", 
                  background: "#ffffff", 
                  border: coalition.isSpeaker ? "2px solid #fbbf24" : "1px solid #cbd5e1", 
                  borderRadius: "16px",
                  boxShadow: coalition.isSpeaker ? "0 0 15px rgba(251, 191, 36, 0.3)" : "none"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                    <h4 style={{ margin: 0, color: "#5b21b6", fontWeight: "900", fontSize: "1.1rem" }}>{coalition.name}</h4>
                    {coalition.isSpeaker && (
                      <span style={{ background: "#fef3c7", color: "#b45309", padding: "2px 8px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: "bold", border: "1px solid #fde68a" }}>
                        👑 СПІКЕР
                      </span>
                    )}
                  </div>
                  
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#475569", fontSize: "0.9rem", marginTop: "8px" }}>
                    <span>Учасників: <b>{coalition.memberCount}</b></span>
                    <span style={{ color: "#7c3aed", fontWeight: "bold", fontSize: "1rem" }}>{coalition.seatCount} мандатів</span>
                  </div>
                  
                  {/* Progress bar of seats relative to total */}
                  <div style={{ background: "#f1f5f9", height: "8px", borderRadius: "4px", marginTop: "12px", overflow: "hidden" }}>
                    <div style={{ 
                      width: `${Math.min(100, (coalition.seatCount / parliamentStats.totalSeats) * 100)}%`, 
                      background: coalition.isSpeaker ? "#fbbf24" : "#8b5cf6", 
                      height: "100%" 
                    }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ------------------- TAB 2: ЗАКОНОПРОЄКТИ ------------------- */}
      {activeTab === "BILLS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", animation: "fadeIn 0.3s ease" }}>
          <div>
            <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>📋 Активні Законопроєкти</h3>
            <p style={{ color: "#475569", fontSize: "0.9rem", margin: "4px 0 0" }}>
              Законопроєкти розглядаються Парламентом. Для ухвалення потрібно &ge; {parliamentStats.quorum} голосів "ЗА". Лідери коаліцій голосують від імені своїх депутатів.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
            {bills.length === 0 ? (
              <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
                Наразі немає активних законопроєктів.
              </div>
            ) : (
              bills.map((bill: any) => {
                const totalVotes = bill.votesFor + bill.votesAgainst + bill.votesAbstain;
                const forPct = totalVotes ? (bill.votesFor / totalVotes) * 100 : 0;
                const againstPct = totalVotes ? (bill.votesAgainst / totalVotes) * 100 : 0;
                
                return (
                  <div key={bill.id} className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: bill.status === "VETOED" ? "2px solid #ef4444" : "1px solid #e2e8f0", borderRadius: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                          <h4 style={{ margin: 0, color: "#4c1d95", fontWeight: "900", fontSize: "1.2rem" }}>{bill.title}</h4>
                          {bill.status === "VETOED" && (
                            <span style={{ background: "#fee2e2", color: "#b91c1c", padding: "2px 8px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "bold" }}>ВЕТОВАНО ПРЕЗИДЕНТОМ</span>
                          )}
                          <span style={{ background: "#f3e8ff", color: "#7e22ce", padding: "2px 8px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: "bold" }}>{bill.effectType}</span>
                        </div>
                        <p style={{ margin: "4px 0 8px", color: "#334155", fontSize: "0.95rem" }}>{bill.description}</p>
                        <div style={{ fontSize: "0.8rem", color: "#64748b" }}>
                          Автор: <b>{bill.authorName}</b> {bill.coalitionName ? `(${bill.coalitionName})` : ""} • Вплив: <b>{bill.effectValue}</b>
                        </div>
                      </div>
                      
                      {/* Countdown */}
                      <div style={{ background: "#f8fafc", padding: "8px 12px", borderRadius: "10px", border: "1px solid #cbd5e1", textAlign: "center", minWidth: "120px" }}>
                        <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: "bold" }}>⏳ Залишилось</div>
                        <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#0f172a" }}>{bill.timeRemaining || "00:00:00"}</div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginTop: "1rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: "bold", marginBottom: "4px" }}>
                        <span style={{ color: "#15803d" }}>ЗА: {bill.votesFor}</span>
                        <span style={{ color: "#64748b" }}>УТРИМАЛИСЬ: {bill.votesAbstain}</span>
                        <span style={{ color: "#b91c1c" }}>ПРОТИ: {bill.votesAgainst}</span>
                      </div>
                      <div style={{ display: "flex", height: "12px", borderRadius: "6px", overflow: "hidden", background: "#f1f5f9" }}>
                        <div style={{ width: `${forPct}%`, background: "#22c55e", transition: "width 0.3s" }} />
                        <div style={{ width: `${againstPct}%`, background: "#ef4444", transition: "width 0.3s" }} />
                      </div>
                    </div>

                    {/* Voting Buttons */}
                    {isCoalitionLeader && bill.status !== "VETOED" && (
                      <div style={{ display: "flex", gap: "10px", marginTop: "1.2rem", flexWrap: "wrap" }}>
                        <button
                          className="btn"
                          onClick={() => handleAction("/api/parliament", { action: "VOTE_BILL", billId: bill.id, voteType: "FOR" }, `VOTE_FOR_${bill.id}`)}
                          disabled={actionLoading === `VOTE_FOR_${bill.id}` || bill.userVote === "FOR"}
                          style={{ flex: 1, background: bill.userVote === "FOR" ? "#bbf7d0" : "#dcfce7", color: "#15803d", border: "1px solid #22c55e", fontWeight: "bold" }}
                        >
                          ✅ Голосувати ЗА
                        </button>
                        <button
                          className="btn"
                          onClick={() => handleAction("/api/parliament", { action: "VOTE_BILL", billId: bill.id, voteType: "AGAINST" }, `VOTE_AGAINST_${bill.id}`)}
                          disabled={actionLoading === `VOTE_AGAINST_${bill.id}` || bill.userVote === "AGAINST"}
                          style={{ flex: 1, background: bill.userVote === "AGAINST" ? "#fecaca" : "#fee2e2", color: "#b91c1c", border: "1px solid #ef4444", fontWeight: "bold" }}
                        >
                          ❌ Голосувати ПРОТИ
                        </button>
                        <button
                          className="btn"
                          onClick={() => handleAction("/api/parliament", { action: "VOTE_BILL", billId: bill.id, voteType: "ABSTAIN" }, `VOTE_ABSTAIN_${bill.id}`)}
                          disabled={actionLoading === `VOTE_ABSTAIN_${bill.id}` || bill.userVote === "ABSTAIN"}
                          style={{ flex: 1, background: bill.userVote === "ABSTAIN" ? "#e2e8f0" : "#f1f5f9", color: "#475569", border: "1px solid #94a3b8", fontWeight: "bold" }}
                        >
                          🤷 Утриматись
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          
          {/* Bill History */}
          {billHistory.length > 0 && (
            <div style={{ marginTop: "1rem" }}>
              <h4 style={{ margin: "0 0 1rem", color: "#334155", fontWeight: "bold" }}>📚 Історія голосувань (останні 20)</h4>
              <div style={{ display: "grid", gap: "10px" }}>
                {billHistory.map((bh: any) => (
                  <div key={bh.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <div>
                      <span style={{ fontWeight: "bold", color: "#1e293b", marginRight: "8px" }}>{bh.title}</span>
                      <span style={{ fontSize: "0.8rem", color: "#64748b" }}>{new Date(bh.createdAt || Date.now()).toLocaleDateString()}</span>
                    </div>
                    <span style={{ 
                      fontWeight: "bold", fontSize: "0.85rem", padding: "2px 8px", borderRadius: "6px",
                      background: bh.status === "PASSED" ? "#dcfce7" : bh.status === "REJECTED" ? "#fee2e2" : "#f3e8ff",
                      color: bh.status === "PASSED" ? "#15803d" : bh.status === "REJECTED" ? "#b91c1c" : "#7e22ce"
                    }}>
                      {bh.status === "PASSED" ? "✅ УХВАЛЕНО" : bh.status === "REJECTED" ? "❌ ВІДХИЛЕНО" : bh.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ------------------- TAB 3: ПЕТИЦІЇ ------------------- */}
      {activeTab === "PETITIONS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", animation: "fadeIn 0.3s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "15px" }}>
            <div>
              <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>📣 Електронні Петиції</h3>
              <p style={{ color: "#475569", fontSize: "0.9rem", margin: "4px 0 0" }}>
                Громадяни можуть подавати петиції Президенту або Парламенту. Якщо петиція набирає необхідну кількість підписів, вона обов'язкова до розгляду.
              </p>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => setShowPetitionModal(true)}
              style={{ background: "#8b5cf6", color: "white", border: "none", padding: "10px 20px", fontWeight: "bold" }}
            >
              + Створити петицію (500 Dirt)
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.2rem" }}>
            {petitions.length === 0 ? (
              <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b", gridColumn: "1 / -1" }}>
                Наразі немає активних петицій. Станьте першим, хто створить!
              </div>
            ) : (
              petitions.map((petition: any) => {
                const pct = Math.min(100, Math.round((petition.signatures / petition.targetSignatures) * 100));
                return (
                  <div key={petition.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <h4 style={{ margin: 0, color: "#000", fontWeight: "900", fontSize: "1.1rem" }}>{petition.title}</h4>
                      <span style={{ fontSize: "0.75rem", background: "#f3e8ff", color: "#7e22ce", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                        {petition.targetType}
                      </span>
                    </div>

                    <p style={{ margin: "8px 0 12px", color: "#475569", fontSize: "0.85rem", minHeight: "40px" }}>{petition.description}</p>
                    
                    <div style={{ fontSize: "0.75rem", color: "#64748b", marginBottom: "10px" }}>
                      Автор: <b>{petition.authorName}</b> • ⏳ {petition.timeRemaining || "До кінця: 2 дні"}
                    </div>

                    {/* Progress */}
                    <div style={{ background: "#e2e8f0", height: "10px", borderRadius: "5px", overflow: "hidden", marginBottom: "6px" }}>
                      <div style={{ width: `${pct}%`, background: "#8b5cf6", height: "100%", transition: "width 0.5s ease" }} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#64748b", fontWeight: "bold", marginBottom: "12px" }}>
                      <span style={{ color: "#6d28d9" }}>{petition.signatures} підписів</span>
                      <span>Ціль: {petition.targetSignatures}</span>
                    </div>

                    {petition.presidentResponse && (
                      <div style={{ background: "#fef3c7", padding: "10px", borderRadius: "8px", border: "1px solid #fde68a", marginBottom: "12px", fontSize: "0.85rem" }}>
                        <b style={{ color: "#b45309" }}>Відповідь Президента:</b> {petition.presidentResponse}
                      </div>
                    )}

                    <button
                      className="btn"
                      onClick={() => handleAction("/api/petitions", { action: "SIGN", petitionId: petition.id }, `SIGN_${petition.id}`)}
                      disabled={actionLoading === `SIGN_${petition.id}` || petition.hasSigned}
                      style={{ 
                        width: "100%", 
                        fontSize: "0.85rem", 
                        fontWeight: "900",
                        background: petition.hasSigned ? "#f1f5f9" : "#ffffff",
                        color: petition.hasSigned ? "#94a3b8" : "#8b5cf6",
                        border: `1px solid ${petition.hasSigned ? "#e2e8f0" : "#8b5cf6"}`
                      }}
                    >
                      {petition.hasSigned ? "✅ Ви вже підписали" : "✍️ Підписати петицію"}
                    </button>
                    
                    {/* President action to respond if it has enough signatures and target is president */}
                    {isPresident && petition.signatures >= petition.targetSignatures && !petition.presidentResponse && (
                      <button
                        className="btn"
                        onClick={() => {
                          const resp = prompt("Введіть відповідь на петицію:");
                          if (resp) {
                            handleAction("/api/petitions", { action: "RESPOND", petitionId: petition.id, response: resp }, `RESP_${petition.id}`);
                          }
                        }}
                        style={{ width: "100%", marginTop: "8px", background: "#fef3c7", color: "#b45309", border: "1px solid #fde68a", fontSize: "0.85rem", fontWeight: "bold" }}
                      >
                        👑 Дати відповідь
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ------------------- TAB 4: ІМПІЧМЕНТ ------------------- */}
      {activeTab === "IMPEACHMENT" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", animation: "fadeIn 0.3s ease" }}>
          
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#fef2f2", border: "2px solid #ef4444", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 10px", color: "#b91c1c", fontWeight: "900" }}>⚖️ Процедура Імпічменту Президента</h3>
            <p style={{ color: "#7f1d1d", fontSize: "0.95rem", margin: "0 0 1rem" }}>
              Якщо рейтинг довіри Президента падає нижче 25%, Парламент має право ініціювати процедуру імпічменту. 
              Для успішного імпічменту потрібно зібрати 2/3 голосів Парламенту під час 24-годинного голосування.
            </p>

            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "center", background: "#ffffff", padding: "1rem", borderRadius: "12px", border: "1px solid #fca5a5" }}>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: "bold" }}>Поточний Рейтинг Президента:</div>
                <div style={{ fontSize: "2rem", fontWeight: "900", color: (gov?.approvalRating || 50) >= 25 ? "#15803d" : "#dc2626" }}>
                  {Math.round(gov?.approvalRating || 50)}%
                </div>
              </div>
              
              {!impeachment?.isActive && (gov?.approvalRating || 50) < 25 && isCoalitionLeader && (
                <button
                  className="btn"
                  onClick={() => handleAction("/api/parliament", { action: "INITIATE_IMPEACHMENT" }, "INITIATE_IMPEACHMENT")}
                  disabled={actionLoading === "INITIATE_IMPEACHMENT"}
                  style={{ background: "#ef4444", color: "white", border: "none", padding: "12px 24px", fontWeight: "900", fontSize: "1rem" }}
                >
                  🚨 Ініціювати Імпічмент
                </button>
              )}
              {!impeachment?.isActive && (gov?.approvalRating || 50) >= 25 && (
                <div style={{ color: "#15803d", fontWeight: "bold", padding: "10px", background: "#dcfce7", borderRadius: "8px" }}>
                  🟢 Рейтинг достатній. Підстав для імпічменту немає.
                </div>
              )}
            </div>
          </div>

          {/* Active Impeachment Status */}
          {impeachment?.isActive && (
            <div className="glass-panel" style={{ padding: "2rem", background: "#fff1f2", border: "2px solid #e11d48", borderRadius: "16px", textAlign: "center" }}>
              <h2 style={{ margin: "0 0 10px", color: "#e11d48", fontWeight: "900", fontSize: "1.8rem" }}>🚨 ІМПІЧМЕНТ АКТИВНИЙ 🚨</h2>
              <div style={{ fontSize: "1.2rem", color: "#881337", marginBottom: "20px" }}>
                Залишилось часу: <b>{impeachment.timeRemaining || "23:59:59"}</b>
              </div>

              <div style={{ display: "flex", justifyContent: "center", gap: "20px", marginBottom: "20px" }}>
                <div style={{ background: "#ffffff", padding: "15px 30px", borderRadius: "12px", border: "2px solid #ef4444" }}>
                  <div style={{ fontSize: "0.9rem", color: "#64748b", fontWeight: "bold" }}>ЗА ІМПІЧМЕНТ</div>
                  <div style={{ fontSize: "2.5rem", fontWeight: "900", color: "#ef4444" }}>{impeachment.votesFor || 0}</div>
                </div>
                <div style={{ background: "#ffffff", padding: "15px 30px", borderRadius: "12px", border: "2px solid #22c55e" }}>
                  <div style={{ fontSize: "0.9rem", color: "#64748b", fontWeight: "bold" }}>ПРОТИ</div>
                  <div style={{ fontSize: "2.5rem", fontWeight: "900", color: "#22c55e" }}>{impeachment.votesAgainst || 0}</div>
                </div>
              </div>

              <div style={{ fontSize: "0.9rem", color: "#4c0519", marginBottom: "20px" }}>
                Потрібно голосів для усунення: <b>{impeachment.requiredVotes || Math.ceil((parliamentStats?.totalSeats || 450) * 0.66)}</b>
              </div>

              {isCoalitionLeader && (
                <div style={{ display: "flex", gap: "15px", justifyContent: "center", flexWrap: "wrap" }}>
                  <button
                    className="btn"
                    onClick={() => handleAction("/api/parliament", { action: "VOTE_IMPEACHMENT", voteType: "FOR" }, "VOTE_IMP_FOR")}
                    disabled={actionLoading === "VOTE_IMP_FOR" || impeachment.userVote === "FOR"}
                    style={{ padding: "12px 24px", fontSize: "1.1rem", fontWeight: "900", background: "#ef4444", color: "white", border: "none" }}
                  >
                    ✊ Голосувати ЗА ІМПІЧМЕНТ
                  </button>
                  <button
                    className="btn"
                    onClick={() => handleAction("/api/parliament", { action: "VOTE_IMPEACHMENT", voteType: "AGAINST" }, "VOTE_IMP_AGAINST")}
                    disabled={actionLoading === "VOTE_IMP_AGAINST" || impeachment.userVote === "AGAINST"}
                    style={{ padding: "12px 24px", fontSize: "1.1rem", fontWeight: "900", background: "#22c55e", color: "white", border: "none" }}
                  >
                    🛡️ Голосувати ПРОТИ
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ✍️ МОДАЛЬНЕ ВІКНО: СТВОРЕННЯ ПЕТИЦІЇ */}
      {showPetitionModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
          background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
          display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000
        }}>
          <div className="glass-panel" style={{ background: "#ffffff", padding: "2rem", borderRadius: "20px", width: "90%", maxWidth: "500px", border: "2px solid #8b5cf6" }}>
            <h3 style={{ margin: "0 0 1.5rem", color: "#5b21b6", fontWeight: "900" }}>📝 Нова Петиція</h3>
            
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.85rem", color: "#475569", fontWeight: "bold", marginBottom: "4px" }}>Заголовок (коротко)</label>
              <input 
                type="text" 
                value={petitionTitle}
                onChange={(e) => setPetitionTitle(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "1rem" }}
                placeholder="Введіть суть проблеми..."
                maxLength={100}
              />
            </div>
            
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.85rem", color: "#475569", fontWeight: "bold", marginBottom: "4px" }}>Детальний опис</label>
              <textarea 
                value={petitionDesc}
                onChange={(e) => setPetitionDesc(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "0.95rem", minHeight: "100px", resize: "vertical" }}
                placeholder="Опишіть, що саме ви пропонуєте змінити..."
                maxLength={1000}
              />
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", fontSize: "0.85rem", color: "#475569", fontWeight: "bold", marginBottom: "4px" }}>Кому адресовано</label>
              <select 
                value={petitionTarget}
                onChange={(e) => setPetitionTarget(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "1rem", background: "#f8fafc" }}
              >
                <option value="PRESIDENT">👑 Президенту</option>
                <option value="PARLIAMENT">🏛️ Парламенту</option>
                <option value="LAW">⚖️ Законодавча ініціатива</option>
              </select>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button 
                className="btn" 
                onClick={() => setShowPetitionModal(false)}
                style={{ background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", fontWeight: "bold", padding: "10px 16px" }}
              >
                Скасувати
              </button>
              <button 
                className="btn" 
                onClick={() => handleAction("/api/petitions", { action: "CREATE_PETITION", title: petitionTitle, description: petitionDesc, targetType: petitionTarget }, "CREATE_PETITION")}
                disabled={actionLoading === "CREATE_PETITION" || !petitionTitle.trim() || !petitionDesc.trim()}
                style={{ background: "#8b5cf6", color: "#ffffff", border: "none", fontWeight: "bold", padding: "10px 20px" }}
              >
                Створити (-500 Dirt)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Стилі анімацій */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}} />
    </div>
  );
}
