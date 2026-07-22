"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function GovernmentPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"FEED" | "BUDGET" | "PROJECTS" | "ELECTIONS" | "LAWS" | "EMERGENCY">("FEED");

  // Тарифні та бюджетні форми
  const [miningTax, setMiningTax] = useState(2.0);
  const [tradeTax, setTradeTax] = useState(1.5);
  const [forexTax, setForexTax] = useState(3.0);

  const fetchGovernmentData = async () => {
    try {
      const res = await fetch("/api/government");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.stateBudget) {
          setMiningTax(json.stateBudget.dirtMiningTax);
          setTradeTax(json.stateBudget.p2pTradeTax);
          setForexTax(json.stateBudget.forexTax);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGovernmentData();
    const interval = setInterval(fetchGovernmentData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handlePostAction = async (payload: any, actionKey: string) => {
    setActionLoading(actionKey);
    try {
      const res = await fetch("/api/government", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      if (res.ok) {
        alert(result.message);
        fetchGovernmentData();
      } else {
        alert("⚠️ " + result.message);
      }
    } catch {
      alert("Помилка виконання дії");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <WormLoader text="Завантаження Державної Канцелярії..." />;

  const gov = data?.government;
  const budget = data?.stateBudget;
  const candidates: any[] = data?.candidates || [];
  const activeDecrees: any[] = data?.activeDecrees || [];
  const actionLogs: any[] = data?.actionLogs || [];
  const projects: any[] = data?.stateProjects || [];
  const impeachment = data?.impeachment;

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      
      {/* 🏛️ ВЕЛИКА ШАПКА УРЯДУ ТА ПРЕЗИДЕНТА */}
      <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "20px", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            width: "90px", height: "90px", borderRadius: "50%", background: "#eff6ff",
            border: "3px solid #0070ff", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "3.5rem", boxShadow: "0 0 25px rgba(0,112,255,0.25)"
          }}>
            {gov?.presidentAvatar || "👑"}
          </div>

          <div style={{ flex: 1, minWidth: "280px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ background: "#0070ff", color: "#fff", padding: "4px 12px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "900" }}>
                🤖 АВТОНОМНИЙ ШІ-ПРЕЗИДЕНТ
              </span>
              <h1 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "2rem" }}>{gov?.presidentName}</h1>
            </div>

            <p style={{ margin: "6px 0 0", color: "#0369a1", fontWeight: "800", fontSize: "1.05rem" }}>
              📜 Доктрина: {gov?.doctrineTitle}
            </p>
            <p style={{ margin: "4px 0 0", color: "#475569", fontSize: "0.9rem", fontStyle: "italic" }}>
              "{gov?.manifesto}"
            </p>
          </div>

          {/* Рейтинг Довіри Народу */}
          <div style={{ background: "#f8fafc", padding: "1.2rem", borderRadius: "16px", border: "1px solid #cbd5e1", textAlign: "center", minWidth: "160px" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⭐ Рейтинг Схвалення</div>
            <div style={{ fontSize: "2.2rem", fontWeight: "900", color: (gov?.approvalRating || 50) >= 50 ? "#15803d" : "#be123c" }}>
              {Math.round(gov?.approvalRating || 50)}%
            </div>
            <div style={{ fontSize: "0.75rem", color: "#0070ff", fontWeight: "bold", marginTop: "2px" }}>
              {(gov?.approvalRating || 50) >= 60 ? "🟢 Народ довіряє" : "⚠️ Зони ризику"}
            </div>
          </div>
        </div>

        {/* 🏢 КАБІНЕТ МІНІСТРІВ */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: "1rem", marginTop: "1.5rem", paddingTop: "1.5rem", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>📊 Міністр Фінансів</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "900", color: "#000" }}>{gov?.financeMinister || "Олексій Банківський"}</div>
          </div>
          <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>🛡️ Міністр Оборони</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "900", color: "#000" }}>{gov?.defenseMinister || "Генерал Черв'яченко"}</div>
          </div>
          <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>🌍 Міністр Закордонних Справ</div>
            <div style={{ fontSize: "0.95rem", fontWeight: "900", color: "#000" }}>{gov?.foreignMinister || "Степан Дипломат"}</div>
          </div>
        </div>
      </div>

      {/* 📌 НАВІГАЦІЙНІ ВКЛАДКИ */}
      <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "1.5rem" }}>
        {[
          { id: "FEED", label: `📰 Дії Уряду (${actionLogs.length})` },
          { id: "BUDGET", label: `💰 Бюджет & Податки` },
          { id: "PROJECTS", label: `🏗️ Мега-Проєкти (${projects.length})` },
          { id: "ELECTIONS", label: `🗳️ 24h Вибори` },
          { id: "LAWS", label: `📜 Декрети & ВЕТО (${activeDecrees.length})` },
          { id: "EMERGENCY", label: `🚨 Стан & Імпічмент` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className="btn"
            style={{
              background: activeTab === tab.id ? "#0070ff" : "#ffffff",
              color: activeTab === tab.id ? "#ffffff" : "#334155",
              border: "1px solid #cbd5e1",
              fontWeight: "900",
              fontSize: "0.9rem",
              padding: "10px 18px",
              whiteSpace: "nowrap"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ------------------- TAB 1: ЖИВА СТРІЧКА ДІЙ ТА ОЦІНКИ (FEED) ------------------- */}
      {activeTab === "FEED" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>⭐ Живий Журнал Рішень ШІ-Президента та Оцінки Громадян</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Президент у грі — це 100% Автономний ШІ (AI). Він самостійно приймає держрішення, виділяє Бюджет та змінює податки. Оцінюйте кожен крок ШІ кнопками 👍 Схвалюю або 👎 Засуджую, формуючи народний рейтинг довіри!
          </p>

          {actionLogs.length === 0 ? (
            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
              Історія дій уряду поки що порожня.
            </div>
          ) : (
            actionLogs.map((log) => (
              <div key={log.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h4 style={{ margin: 0, color: "#0070ff", fontWeight: "900", fontSize: "1.1rem" }}>{log.title}</h4>
                    <p style={{ margin: "4px 0 0", color: "#334155", fontSize: "0.9rem" }}>{log.description}</p>
                    <span style={{ fontSize: "0.75rem", color: "#94a3b8", fontWeight: "bold" }}>
                      📅 {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {/* Оцінки 👍 / 👎 */}
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <button
                      className="btn"
                      onClick={() => handlePostAction({ action: "RATE_ACTION", actionId: log.id, ratingType: "SUPPORT" }, `RATE_SUP_${log.id}`)}
                      disabled={actionLoading === `RATE_SUP_${log.id}`}
                      style={{
                        background: log.myRating === "SUPPORT" ? "#dcfce7" : "#f1f5f9",
                        color: "#15803d",
                        border: log.myRating === "SUPPORT" ? "2px solid #15803d" : "1px solid #cbd5e1",
                        fontSize: "0.85rem",
                        fontWeight: "900",
                        padding: "6px 12px"
                      }}
                    >
                      👍 Схвалюю ({log.supportVotesCount})
                    </button>

                    <button
                      className="btn"
                      onClick={() => handlePostAction({ action: "RATE_ACTION", actionId: log.id, ratingType: "CONDEMN" }, `RATE_CON_${log.id}`)}
                      disabled={actionLoading === `RATE_CON_${log.id}`}
                      style={{
                        background: log.myRating === "CONDEMN" ? "#ffe4e6" : "#f1f5f9",
                        color: "#be123c",
                        border: log.myRating === "CONDEMN" ? "2px solid #be123c" : "1px solid #cbd5e1",
                        fontSize: "0.85rem",
                        fontWeight: "900",
                        padding: "6px 12px"
                      }}
                    >
                      👎 Засуджую ({log.condemnVotesCount})
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ------------------- TAB 2: ДЕРЖАВНИЙ БЮДЖЕТ ТА ПОДАТКИ (BUDGET) ------------------- */}
      {activeTab === "BUDGET" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Стан Казни */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 1rem", color: "#000", fontWeight: "900" }}>💰 Стан Державної Казни та Галузевих Фондів</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem" }}>
              
              <div style={{ background: "#eff6ff", padding: "14px", borderRadius: "12px", border: "1px solid #0070ff" }}>
                <div style={{ fontSize: "0.8rem", color: "#0369a1", fontWeight: "bold" }}>👑 Головна Казна Країни</div>
                <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#0070ff" }}>
                  {Math.round(budget?.treasury || 0).toLocaleString()} Dirt
                </div>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🛡️ Фонд Оборони</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#991b1b" }}>
                  {Math.round(budget?.defenseFund || 0).toLocaleString()} Dirt
                </div>
                <button
                  className="btn"
                  onClick={() => handlePostAction({ action: "ALLOCATE_BUDGET", budgetType: "DEFENSE", amount: 10000 }, "ALLOC_DEF")}
                  disabled={actionLoading === "ALLOC_DEF"}
                  style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}
                >
                  +10k у Оборону
                </button>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Фонд Майнінгу</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#047857" }}>
                  {Math.round(budget?.miningFund || 0).toLocaleString()} Dirt
                </div>
                <button
                  className="btn"
                  onClick={() => handlePostAction({ action: "ALLOCATE_BUDGET", budgetType: "MINING", amount: 10000 }, "ALLOC_MIN")}
                  disabled={actionLoading === "ALLOC_MIN"}
                  style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}
                >
                  +10k у Майнінг
                </button>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏥 Соціальний Фонд</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#6b21a8" }}>
                  {Math.round(budget?.socialFund || 0).toLocaleString()} Dirt
                </div>
                <button
                  className="btn"
                  onClick={() => handlePostAction({ action: "ALLOCATE_BUDGET", budgetType: "SOCIAL", amount: 10000 }, "ALLOC_SOC")}
                  disabled={actionLoading === "ALLOC_SOC"}
                  style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}
                >
                  +10k у Соціалку
                </button>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏦 Страховий Резерв</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#0284c7" }}>
                  {Math.round(budget?.reserveFund || 0).toLocaleString()} Dirt
                </div>
                <button
                  className="btn"
                  onClick={() => handlePostAction({ action: "ALLOCATE_BUDGET", budgetType: "RESERVE", amount: 10000 }, "ALLOC_RES")}
                  disabled={actionLoading === "ALLOC_RES"}
                  style={{ marginTop: "8px", fontSize: "0.75rem", padding: "4px 8px", width: "100%" }}
                >
                  +10k у Резерв
                </button>
              </div>
            </div>
          </div>

          {/* Податковий Регулятор */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 1rem", color: "#000", fontWeight: "900" }}>🏷️ Податковий & Тарифний Регулятор Країни</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1.2rem" }}>
              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#334155" }}>
                  ⛏️ Податок на видобуток Dirt: <b>{miningTax}%</b>
                </label>
                <input
                  type="range" min="0" max="10" step="0.5"
                  value={miningTax} onChange={(e) => setMiningTax(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#334155" }}>
                  🤝 Торгове мито P2P ринку: <b>{tradeTax}%</b>
                </label>
                <input
                  type="range" min="0" max="8" step="0.5"
                  value={tradeTax} onChange={(e) => setTradeTax(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#334155" }}>
                  🌍 Експортне мито FOREX ($/€): <b>{forexTax}%</b>
                </label>
                <input
                  type="range" min="0" max="15" step="0.5"
                  value={forexTax} onChange={(e) => setForexTax(Number(e.target.value))}
                  style={{ width: "100%", marginTop: "6px" }}
                />
              </div>
            </div>

            <button
              className="btn"
              onClick={() => handlePostAction({ action: "SET_TAX_RATES", miningTax, tradeTax, forexTax }, "SET_TAX")}
              disabled={actionLoading === "SET_TAX"}
              style={{ marginTop: "1.2rem", fontWeight: "900" }}
            >
              🏷️ Зберегти та Затвердити нові Тарифи
            </button>
          </div>
        </div>
      )}

      {/* ------------------- TAB 3: НАЦІОНАЛЬНІ МЕГА-ПРОЄКТИ (PROJECTS) ------------------- */}
      {activeTab === "PROJECTS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>🏗️ Будівництво Державних Мега-Проєктів</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Масштабні інфраструктурні споруди країни, які підсилюють економіку та оборону всіх громадян.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.2rem", marginTop: "0.5rem" }}>
            {projects.map((proj) => {
              const pct = Math.min(100, Math.round((proj.currentFunding / proj.targetCost) * 100));
              return (
                <div key={proj.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: proj.isCompleted ? "2px solid #15803d" : "1px solid #cbd5e1", borderRadius: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h4 style={{ margin: 0, color: "#000", fontWeight: "900", fontSize: "1.1rem" }}>{proj.title}</h4>
                    <span style={{ fontSize: "0.75rem", background: proj.isCompleted ? "#dcfce7" : "#e0f2fe", color: proj.isCompleted ? "#15803d" : "#0369a1", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                      {proj.isCompleted ? "✅ ЗАВЕРШЕНО" : `🏗️ ${pct}%`}
                    </span>
                  </div>

                  <p style={{ margin: "8px 0 12px", color: "#475569", fontSize: "0.85rem" }}>{proj.description}</p>

                  {/* Шкала Прогресу */}
                  <div style={{ background: "#e2e8f0", height: "12px", borderRadius: "6px", overflow: "hidden", marginBottom: "8px" }}>
                    <div style={{ width: `${pct}%`, background: proj.isCompleted ? "#15803d" : "#0070ff", height: "100%", transition: "width 0.5s ease" }} />
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#64748b", fontWeight: "bold", marginBottom: "12px" }}>
                    <span>{proj.currentFunding.toLocaleString()} Dirt</span>
                    <span>Ціль: {proj.targetCost.toLocaleString()} Dirt</span>
                  </div>

                  {!proj.isCompleted && (
                    <button
                      className="btn"
                      onClick={() => handlePostAction({ action: "FUND_PROJECT", projectId: proj.id, amount: 10000 }, `FUND_${proj.id}`)}
                      disabled={actionLoading === `FUND_${proj.id}`}
                      style={{ width: "100%", fontSize: "0.85rem" }}
                    >
                      💰 Виділити 10,000 Dirt з Бюджету
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------- TAB 4: 24h ВИБОРИ ПРЕЗИДЕНТА (ELECTIONS) ------------------- */}
      {activeTab === "ELECTIONS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>🗳️ Всенародні 24-Годинні Вибори Президента</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Кожні 24 години народ обирає нового Президента серед 4 кандидатів з унікальними ідеологічними програмами!
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.2rem", marginTop: "0.5rem" }}>
            {candidates.map((cand) => (
              <div key={cand.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px", textAlign: "center" }}>
                <div style={{ fontSize: "3rem", marginBottom: "4px" }}>{cand.avatar}</div>
                <h4 style={{ margin: 0, color: "#000", fontWeight: "900" }}>{cand.name}</h4>
                <div style={{ fontSize: "0.8rem", color: "#0369a1", fontWeight: "bold", margin: "4px 0" }}>
                  {cand.doctrineTitle}
                </div>
                <p style={{ fontSize: "0.82rem", color: "#475569", fontStyle: "italic", margin: "6px 0 12px" }}>
                  "{cand.manifesto}"
                </p>

                <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#0070ff", marginBottom: "10px" }}>
                  🗳️ {cand.votesCount} голосів
                </div>

                <button
                  className="btn"
                  onClick={() => handlePostAction({ action: "VOTE_ELECTION", candidateId: cand.id }, `VOTE_CAND_${cand.id}`)}
                  disabled={actionLoading === `VOTE_CAND_${cand.id}`}
                  style={{ width: "100%", fontWeight: "900" }}
                >
                  🗳️ Проголосувати ЗА
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------- TAB 5: ДЕКРЕТИ ТА ДЕМОКРАТИЧНЕ ВЕТО (LAWS) ------------------- */}
      {activeTab === "LAWS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>📜 Президентські Декрети та Референдум ВЕТО</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Якщо указ Президента порушує ваші інтереси, ви можете об'єднатися з іншими гравцями та накласти **Демократичне ВЕТО**!
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "0.5rem" }}>
            {activeDecrees.map((decree) => (
              <div key={decree.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: decree.isVetoed ? "2px solid #be123c" : "1px solid #cbd5e1", borderRadius: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h4 style={{ margin: 0, color: decree.isVetoed ? "#be123c" : "#0070ff", fontWeight: "900", fontSize: "1.15rem" }}>
                      {decree.title}
                    </h4>
                    <p style={{ margin: "6px 0", color: "#334155", fontSize: "0.92rem" }}>{decree.description}</p>
                    <div style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#be123c" }}>
                      🚫 Проголосувало ПРОТИ: {decree.vetoVotesCount} з {decree.totalPlayers} громадян ({decree.vetoPercentage}%)
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="btn"
                      onClick={() => handlePostAction({ action: "VOTE_VETO", decreeId: decree.id, voteType: "SUPPORT" }, `DEC_SUP_${decree.id}`)}
                      disabled={actionLoading === `DEC_SUP_${decree.id}`}
                      style={{ background: "#dcfce7", color: "#15803d", border: "1px solid #15803d", fontWeight: "900" }}
                    >
                      👍 Голосувати ЗА
                    </button>

                    <button
                      className="btn"
                      onClick={() => handlePostAction({ action: "VOTE_VETO", decreeId: decree.id, voteType: "VETO" }, `DEC_VETO_${decree.id}`)}
                      disabled={actionLoading === `DEC_VETO_${decree.id}`}
                      style={{ background: "#ffe4e6", color: "#be123c", border: "1px solid #be123c", fontWeight: "900" }}
                    >
                      👎 Голосувати ПРОТИ (ВЕТО)
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------- TAB 6: НАДЗВИЧАЙНИЙ СТАН ТА ІМПІЧМЕНТ (EMERGENCY) ------------------- */}
      {activeTab === "EMERGENCY" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Оголошення Надзвичайного стану */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 0.8rem", color: "#000", fontWeight: "900" }}>🚨 Оголошення Надзвичайного чи Воєнного Стану</h3>
            <p style={{ color: "#475569", fontSize: "0.88rem", margin: "0 0 1rem" }}>
              Запроваджується Президентом у момент економічних криз або воєнних загроз для захисту фортець і банків на 60 хвилин.
            </p>

            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              <button
                className="btn"
                onClick={() => handlePostAction({ action: "DECLARE_EMERGENCY", emergencyType: "ECONOMIC" }, "EMERG_ECO")}
                disabled={actionLoading === "EMERG_ECO"}
                style={{ background: "#fef3c7", color: "#b45309", border: "1px solid #b45309", fontWeight: "900" }}
              >
                ⚠️ Запровадити Надзвичайний Економічний Стан
              </button>

              <button
                className="btn"
                onClick={() => handlePostAction({ action: "DECLARE_EMERGENCY", emergencyType: "MARTIAL" }, "EMERG_WAR")}
                disabled={actionLoading === "EMERG_WAR"}
                style={{ background: "#ffe4e6", color: "#be123c", border: "1px solid #be123c", fontWeight: "900" }}
              >
                🚨 Запровадити Воєнний Стан у Секторах
              </button>
            </div>
          </div>

          {/* Процедура Імпічменту */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #be123c", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 0.8rem", color: "#be123c", fontWeight: "900" }}>⚖️ Процедура Народного Імпічменту Президента</h3>
            <p style={{ color: "#475569", fontSize: "0.88rem", margin: "0 0 1rem" }}>
              Якщо рейтинг схвалення Президента падає нижче <b>35%</b>, громадяни мають право ініціювати дострокове усунення Президента з посади більшістю голосів (&gt;50%).
            </p>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
              <div>
                <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#000" }}>
                  Підтримали Імпічмент: {impeachment?.votesCount} з {impeachment?.totalPlayers} громадян ({impeachment?.percentage}%)
                </div>
                <div style={{ fontSize: "0.8rem", color: impeachment?.isEligible ? "#15803d" : "#be123c", fontWeight: "bold", marginTop: "4px" }}>
                  {impeachment?.isEligible ? "🟢 Умови для Імпічменту виконанні (Рейтинг &lt; 35%)" : "🔴 Неможливо (Рейтинг Президента вище 35%)"}
                </div>
              </div>

              <button
                className="btn"
                onClick={() => handlePostAction({ action: "VOTE_IMPEACHMENT" }, "IMP_VOTE")}
                disabled={actionLoading === "IMP_VOTE" || !impeachment?.isEligible || impeachment?.hasVotedImpeachment}
                style={{ background: "#be123c", color: "#ffffff", fontWeight: "900", padding: "10px 20px" }}
              >
                {impeachment?.hasVotedImpeachment ? "✅ Ви вже підтримали Імпічмент" : "⚖️ Підтримати Імпічмент Президента"}
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
