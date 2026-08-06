"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

function RatesSparkline({ data, color, height = 40, width = 180 }: { data: number[]; color: string; height?: number; width?: number }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 4;
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / range) * (height - pad * 2);
    return `${x},${y}`;
  }).join(" ");

  const lastPt = pts.split(" ").at(-1)?.split(",") || ["0", "0"];

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }}>
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="3.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
}

export default function GovernmentPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"FEED" | "INFRASTRUCTURE" | "BUDGET" | "PROJECTS" | "ELECTIONS" | "HISTORY" | "LAWS" | "EMERGENCY">("FEED");

  // Тарифні та бюджетні форми
  const [miningTax, setMiningTax] = useState(2.0);
  const [tradeTax, setTradeTax] = useState(1.5);
  const [forexTax, setForexTax] = useState(3.0);

  // Реєстрація кандидата
  const [showRegModal, setShowRegModal] = useState(false);
  const [candAvatar, setCandAvatar] = useState("👔");
  const [candDoctrine, setCandDoctrine] = useState("POPULIST");
  const [candDoctrineTitle, setCandDoctrineTitle] = useState("Народна Свобода");
  const [candManifesto, setCandManifesto] = useState("Зробимо Worm-Place великим!");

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
              <span style={{ background: gov?.presidentIsAI ? "#0070ff" : "#16a34a", color: "#fff", padding: "4px 12px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "900" }}>
                {gov?.presidentIsAI ? "🤖 ШІ-Президент" : "👤 Гравець-Президент"}
              </span>
              <span style={{ background: "#475569", color: "#fff", padding: "4px 12px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "900" }}>
                Термін: {gov?.termNumber || 1} (Поспіль: {gov?.consecutiveTerms || 1})
              </span>
              <span style={{ background: "#eab308", color: "#000", padding: "4px 12px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "900" }}>
                Стадія: {gov?.electionPhase || "GOVERNING"}
              </span>
              <h1 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "2rem" }}>{gov?.presidentName}</h1>
            </div>
            
            {data?.isCurrentUserPresident && (
              <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
                <button className="btn" onClick={() => handlePostAction({ action: "ISSUE_DECREE", effectType: "MINING_BOOST" }, "DECREE")} style={{ background: "#0070ff", color: "#fff", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", fontSize: "0.8rem" }}>📜 Видати Декрет</button>
                <button className="btn" onClick={() => {
                  const uid = prompt("ID гравця для посади міністра фінансів:");
                  if(uid) handlePostAction({ action: "APPOINT_MINISTER", ministerRole: "finance", targetUserId: uid }, "MINISTER");
                }} style={{ background: "#0070ff", color: "#fff", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", fontSize: "0.8rem" }}>👔 Призначити Міністра</button>
                <button className="btn" onClick={() => handlePostAction({ action: "BUILD_FACILITY", facilityType: "FARM" }, "BUILD")} style={{ background: "#0070ff", color: "#fff", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", fontSize: "0.8rem" }}>🏗️ Побудувати Споруду</button>
                <button className="btn" onClick={() => handlePostAction({ action: "ALLOCATE_BUDGET", budgetType: "military", amount: 1000 }, "BUDGET")} style={{ background: "#0070ff", color: "#fff", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", fontSize: "0.8rem" }}>💰 Розподілити Бюджет</button>
              </div>
            )}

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
        <a href="/parliament" className="btn btn-secondary" style={{ textDecoration: "none", background: "#f8fafc", color: "#334155", border: "1px solid #cbd5e1", fontWeight: "900", fontSize: "0.9rem", padding: "10px 18px", whiteSpace: "nowrap" }}>
          🏛️ Перейти до Парламенту
        </a>
        {[
          { id: "FEED", label: `📰 Дії Уряду (${actionLogs.length})` },
          { id: "INFRASTRUCTURE", label: `🏗️ Інфраструктура Уряду` },
          { id: "BUDGET", label: `💰 Бюджет & Податки` },
          { id: "PROJECTS", label: `🏗️ Мега-Проєкти (${projects.length})` },
          { id: "ELECTIONS", label: `🗳️ Вибори` },
          { id: "HISTORY", label: `📜 Історія Виборів` },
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

      {/* ------------------- TAB 1.5: ІНФРАСТРУКТУРА ТА БУДІВНИЦТВО (INFRASTRUCTURE) ------------------- */}
      {activeTab === "INFRASTRUCTURE" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#f0fdf4", border: "2px solid #047857", borderRadius: "16px" }}>
            <h3 style={{ margin: 0, color: "#047857", fontSize: "1.2rem", fontWeight: "900" }}>
              🏗️ ДЕРЖАВНЕ БУДІВНИЦТВО РОБОЧИХ МІСЦЬ ТА СПОРУД
            </h3>
            <p style={{ margin: "4px 0 0", color: "#334155", fontSize: "0.88rem" }}>
              Згідно з макроекономічним законом, гравці не будують приватні об'єкти довільно. Будівництво <b>Біо-Ферм, Копалень, Майстерень та Медцентрів</b> здійснюється Урядом з Державної Казни (25,000 Dirt за об'єкт).
            </p>
          </div>

          {/* Панель 4 Державних РесуРСІВ: Обсяг в наявності + Виробництво + Споживання */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
            <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #16a34a" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🌾 Біо-Харчування</div>
              <div style={{ fontSize: "1.3rem", fontWeight: "900", color: (data?.stateResources?.foodStock >= (data?.stateResources?.maxStock || 100000)) ? "#dc2626" : "#16a34a", marginTop: "2px" }}>
                📦 {Math.round(data?.stateResources?.foodStock || 2000).toLocaleString()} / {Math.round(data?.stateResources?.maxStock || 100000).toLocaleString()} шт
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#047857", marginTop: "2px" }}>
                ⚡ Виробництво: +{Math.round(data?.stateResources?.foodProduction || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#dc2626", marginTop: "2px" }}>
                🛒 Споживання: -{Math.round(data?.stateResources?.foodConsumption || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                🏷️ Ціна: <b>{data?.stateResources?.foodPrice || 10} Dirt/шт</b>
              </div>

              {/* Графік тренду у стилі Rates */}
              {data?.resourceHistory && data.resourceHistory.length > 1 && (
                <div style={{ marginTop: "0.8rem", paddingTop: "0.5rem", borderTop: "1px dashed #cbd5e1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#64748b", fontWeight: "bold", marginBottom: "2px" }}>
                    <span>📊 Динаміка запасу</span>
                    <span>Min: {Math.round(Math.min(...data.resourceHistory.map((h: any) => h.foodStock)))} | Max: {Math.round(Math.max(...data.resourceHistory.map((h: any) => h.foodStock)))}</span>
                  </div>
                  <RatesSparkline data={data.resourceHistory.map((h: any) => h.foodStock)} color="#16a34a" />
                </div>
              )}
            </div>

            <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #0284c7" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💎 Драгоцінності / Руда</div>
              <div style={{ fontSize: "1.3rem", fontWeight: "900", color: (data?.stateResources?.gemStock >= (data?.stateResources?.maxStock || 100000)) ? "#dc2626" : "#0284c7", marginTop: "2px" }}>
                📦 {Math.round(data?.stateResources?.gemStock || 1000).toLocaleString()} / {Math.round(data?.stateResources?.maxStock || 100000).toLocaleString()} шт
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#0369a1", marginTop: "2px" }}>
                ⚡ Виробництво: +{Math.round(data?.stateResources?.gemProduction || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#dc2626", marginTop: "2px" }}>
                🛒 Споживання: -{Math.round(data?.stateResources?.gemConsumption || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                🏷️ Ціна: <b>{data?.stateResources?.gemPrice || 25} Dirt/шт</b>
              </div>

              {data?.resourceHistory && data.resourceHistory.length > 1 && (
                <div style={{ marginTop: "0.8rem", paddingTop: "0.5rem", borderTop: "1px dashed #cbd5e1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#64748b", fontWeight: "bold", marginBottom: "2px" }}>
                    <span>📊 Динаміка запасу</span>
                    <span>Min: {Math.round(Math.min(...data.resourceHistory.map((h: any) => h.gemStock)))} | Max: {Math.round(Math.max(...data.resourceHistory.map((h: any) => h.gemStock)))}</span>
                  </div>
                  <RatesSparkline data={data.resourceHistory.map((h: any) => h.gemStock)} color="#0284c7" />
                </div>
              )}
            </div>

            <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #d97706" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🛠️ Інструменти</div>
              <div style={{ fontSize: "1.3rem", fontWeight: "900", color: (data?.stateResources?.toolStock >= (data?.stateResources?.maxStock || 100000)) ? "#dc2626" : "#d97706", marginTop: "2px" }}>
                📦 {Math.round(data?.stateResources?.toolStock || 500).toLocaleString()} / {Math.round(data?.stateResources?.maxStock || 100000).toLocaleString()} шт
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#b45309", marginTop: "2px" }}>
                ⚡ Виробництво: +{Math.round(data?.stateResources?.toolProduction || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#dc2626", marginTop: "2px" }}>
                🛒 Споживання: -{Math.round(data?.stateResources?.toolConsumption || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                🏷️ Ціна: <b>{data?.stateResources?.toolPrice || 30} Dirt/шт</b>
              </div>

              {data?.resourceHistory && data.resourceHistory.length > 1 && (
                <div style={{ marginTop: "0.8rem", paddingTop: "0.5rem", borderTop: "1px dashed #cbd5e1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#64748b", fontWeight: "bold", marginBottom: "2px" }}>
                    <span>📊 Динаміка запасу</span>
                    <span>Min: {Math.round(Math.min(...data.resourceHistory.map((h: any) => h.toolStock)))} | Max: {Math.round(Math.max(...data.resourceHistory.map((h: any) => h.toolStock)))}</span>
                  </div>
                  <RatesSparkline data={data.resourceHistory.map((h: any) => h.toolStock)} color="#d97706" />
                </div>
              )}
            </div>

            <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #dc2626" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏥 Медпрепарати</div>
              <div style={{ fontSize: "1.3rem", fontWeight: "900", color: (data?.stateResources?.medStock >= (data?.stateResources?.maxStock || 100000)) ? "#dc2626" : "#dc2626", marginTop: "2px" }}>
                📦 {Math.round(data?.stateResources?.medStock || 400).toLocaleString()} / {Math.round(data?.stateResources?.maxStock || 100000).toLocaleString()} шт
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#b91c1c", marginTop: "2px" }}>
                ⚡ Виробництво: +{Math.round(data?.stateResources?.medProduction || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: "bold", color: "#dc2626", marginTop: "2px" }}>
                🛒 Споживання: -{Math.round(data?.stateResources?.medConsumption || 0)} шт/хв
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                🏷️ Ціна: <b>{data?.stateResources?.medPrice || 15} Dirt/шт</b>
              </div>

              {data?.resourceHistory && data.resourceHistory.length > 1 && (
                <div style={{ marginTop: "0.8rem", paddingTop: "0.5rem", borderTop: "1px dashed #cbd5e1" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "#64748b", fontWeight: "bold", marginBottom: "2px" }}>
                    <span>📊 Динаміка запасу</span>
                    <span>Min: {Math.round(Math.min(...data.resourceHistory.map((h: any) => h.medStock)))} | Max: {Math.round(Math.max(...data.resourceHistory.map((h: any) => h.medStock)))}</span>
                  </div>
                  <RatesSparkline data={data.resourceHistory.map((h: any) => h.medStock)} color="#dc2626" />
                </div>
              )}
            </div>
          </div>

          {/* Інформаційна панель Автономного Будівництва ШІ-Президентом */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <h4 style={{ margin: "0 0 0.5rem", color: "#000", fontWeight: "900" }}>🤖 Автономне Планування Інфраструктури ШІ-Президентом</h4>
            <p style={{ margin: 0, color: "#475569", fontSize: "0.88rem" }}>
              Гравці більше не будують споруди вручну. ШІ-Президент накопичує кошти в <b>Головній Казні Країни ({Math.round(data?.stateBudget?.treasury || 0).toLocaleString()} Dirt)</b> та самостійно розбудовує інфраструктуру (25,000 Dirt за об'єкт) при дефіциті товарів або загрозі безробіття (заповненість вакансій &ge; 80%)!
            </p>
          </div>

          {/* Список Збудованих Споруд */}
          <h4 style={{ margin: "1rem 0 0.5rem", color: "#000", fontWeight: "900" }}>🏢 Існуючі Державні Об'єкти ({data?.stateFacilities?.length || 0})</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
            {(data?.stateFacilities || []).map((fac: any) => {
              const facSum = (fac.assignedWorms || []).reduce((sum: number, w: any) => sum + (w.hashRate || 0), 0);
              let realOutput = 0;
              if (fac.assignedWorms && fac.assignedWorms.length > 0) {
                if (fac.type === "FARM") realOutput = Math.max(1, Math.round((facSum / 250) * 10) / 10);
                else if (fac.type === "MINE") realOutput = Math.max(1, Math.round((facSum / 400) * 10) / 10);
                else if (fac.type === "WORKSHOP") realOutput = Math.max(1, Math.round((facSum / 500) * 10) / 10);
                else if (fac.type === "MEDICAL_CENTER") realOutput = Math.max(1, Math.round((facSum / 600) * 10) / 10);
              }
              if (fac.type === "WAREHOUSE") {
                return (
                  <div key={fac.id} className="glass-panel" style={{ padding: "1.2rem", background: "#f8fafc", border: "2px solid #64748b", borderRadius: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <b style={{ fontSize: "1rem", color: "#475569" }}>📦 {fac.name}</b>
                      <span style={{ fontSize: "0.75rem", background: "#e2e8f0", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                        Склад
                      </span>
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "#334155", marginTop: "6px", fontWeight: "bold" }}>
                      Місткість: <span style={{ color: "#0284c7" }}>+250,000 одиниць</span>
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#991b1b", marginTop: "4px" }}>
                      Всі споруди (50/хв) та склади (500/хв)
                    </div>
                  </div>
                );
              }

              return (
                <div key={fac.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <b style={{ fontSize: "1rem", color: "#0070ff" }}>{fac.name}</b>
                    <span style={{ fontSize: "0.75rem", background: "#e2e8f0", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                      Рівень {fac.level}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "#334155", marginTop: "6px" }}>
                    Врожайність: <b style={{ color: realOutput > 0 ? "#16a34a" : "#dc2626" }}>+{realOutput} одиниць/хв</b> {fac.assignedWorms?.length === 0 && <span style={{ fontSize: "0.75rem", color: "#dc2626" }}>(0 робітників)</span>}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "4px" }}>
                    Працює черв'яків: <b>{fac.assignedWorms?.length || 0} / {fac.capacity}</b>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------- TAB 2: ДЕРЖАВНИЙ БЮДЖЕТ ТА ПОДАТКИ (BUDGET) ------------------- */}
      {activeTab === "BUDGET" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Стан Казни & Фінансове Сальдо */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "10px" }}>
              <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>📊 Стан Державної Казни & Фінансове Сальдо</h3>
              {(() => {
                const estTax = budget?.estimatedTaxRevenue || 0;
                const rentCost = (data?.stateFacilities || []).reduce((acc: number, f: any) => acc + (f.type === "WAREHOUSE" ? 500 : 50), 0);
                const net = estTax - rentCost;
                return (
                  <span style={{
                    padding: "6px 14px", borderRadius: "20px", fontWeight: "900", fontSize: "0.85rem",
                    background: net >= 0 ? "#dcfce7" : "#fee2e2",
                    color: net >= 0 ? "#15803d" : "#991b1b",
                    border: net >= 0 ? "1px solid #86efac" : "1px solid #fca5a5"
                  }}>
                    {net >= 0 ? `🟢 Профіцит Бюджету (+${Math.round(net * 10) / 10} Dirt/хв)` : `🚨 Дефіцит Бюджету (${Math.round(net * 10) / 10} Dirt/хв)`}
                  </span>
                );
              })()}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem" }}>
              
              <div style={{ background: "#eff6ff", padding: "14px", borderRadius: "12px", border: "1px solid #0070ff" }}>
                <div style={{ fontSize: "0.8rem", color: "#0369a1", fontWeight: "bold" }}>👑 Головна Казна Країни</div>
                <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#0070ff" }}>
                  {Math.round(budget?.treasury || 0).toLocaleString()} Dirt
                </div>
                <div style={{ fontSize: "0.75rem", color: "#0284c7", marginTop: "4px" }}>Вільні грошові резерви</div>
              </div>

              <div style={{ background: "#f0fdf4", padding: "14px", borderRadius: "12px", border: "1px solid #bbf7d0" }}>
                <div style={{ fontSize: "0.8rem", color: "#047857", fontWeight: "bold" }}>📥 Податкові Надходження (Дохід)</div>
                <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#047857" }}>
                  +{(budget?.estimatedTaxRevenue || 0).toLocaleString()} Dirt / хв
                </div>
                <div style={{ fontSize: "0.75rem", color: "#15803d", marginTop: "4px" }}>
                  Від видобутку робітників ({budget?.dirtMiningTax || 2.0}%)
                </div>
              </div>

              <div style={{ background: "#fef2f2", padding: "14px", borderRadius: "12px", border: "1px solid #fca5a5" }}>
                <div style={{ fontSize: "0.8rem", color: "#991b1b", fontWeight: "bold" }}>💸 Оренда Споруд (Витрати)</div>
                <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#991b1b" }}>
                  -{( (data?.stateFacilities || []).reduce((acc: number, f: any) => acc + (f.type === "WAREHOUSE" ? 500 : 50), 0) ).toLocaleString()} Dirt / хв
                </div>
                <div style={{ fontSize: "0.75rem", color: "#b91c1c", marginTop: "4px" }}>
                  Виплата закордонним власникам за {data?.stateFacilities?.length || 0} об'єктів
                </div>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🛡️ Фонд Оборони</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#991b1b" }}>
                  {Math.round(budget?.defenseFund || 0).toLocaleString()} Dirt
                </div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "4px" }}>Цільовий резерв армії</div>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Фонд Майнінгу</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#047857" }}>
                  {Math.round(budget?.miningFund || 0).toLocaleString()} Dirt
                </div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "4px" }}>Цільовий резерв видобутку</div>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏥 Соціальний Фонд</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#6b21a8" }}>
                  {Math.round(budget?.socialFund || 0).toLocaleString()} Dirt
                </div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "4px" }}>Цільовий соцрезерв</div>
              </div>

              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏦 Страховий Резерв</div>
                <div style={{ fontSize: "1.3rem", fontWeight: "900", color: "#0284c7" }}>
                  {Math.round(budget?.reserveFund || 0).toLocaleString()} Dirt
                </div>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "4px" }}>Страхування збитків</div>
              </div>
            </div>

            {/* Виробіток Державних Споруд (Надходження Товарів у Держрезерв) */}
            <div style={{ marginTop: "1.5rem", paddingTop: "1.2rem", borderTop: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "0.9rem", fontWeight: "900", color: "#000", marginBottom: "0.8rem" }}>
                🌾 Щомиттєве Виробництво Державного Сектора (Надходження в Держрезерв):
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "0.8rem" }}>
                <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>🌾 Біо-Харчування:</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#16a34a" }}>
                    +{(data?.stateResources?.foodProduction || 0)} шт/хв
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>💎 Драгоцінності:</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#0284c7" }}>
                    +{(data?.stateResources?.gemProduction || 0)} шт/хв
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>🛠️ Інструменти:</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#d97706" }}>
                    +{(data?.stateResources?.toolProduction || 0)} шт/хв
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>
                  <span style={{ fontSize: "0.78rem", color: "#64748b" }}>🏥 Медзасоби:</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: "#dc2626" }}>
                    +{(data?.stateResources?.medProduction || 0)} шт/хв
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Чинні Податкові Ставки */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 0.5rem", color: "#000", fontWeight: "900" }}>🏷️ Державні Податкові Ставки & Мита</h3>
            
            {data?.isCurrentUserPresident ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <label style={{ fontWeight: "bold", display: "block" }}>Податок на видобуток (Mining Tax %)</label>
                  <input type="range" min="0.5" max="12" step="0.5" value={miningTax} onChange={(e) => setMiningTax(Number(e.target.value))} />
                  <span style={{ marginLeft: "10px", fontWeight: "bold" }}>{miningTax}%</span>
                </div>
                <div>
                  <label style={{ fontWeight: "bold", display: "block" }}>Торгове мито (Trade Tax %)</label>
                  <input type="range" min="0.5" max="8" step="0.5" value={tradeTax} onChange={(e) => setTradeTax(Number(e.target.value))} />
                  <span style={{ marginLeft: "10px", fontWeight: "bold" }}>{tradeTax}%</span>
                </div>
                <div>
                  <label style={{ fontWeight: "bold", display: "block" }}>Експортне мито (Forex Tax %)</label>
                  <input type="range" min="0.5" max="8" step="0.5" value={forexTax} onChange={(e) => setForexTax(Number(e.target.value))} />
                  <span style={{ marginLeft: "10px", fontWeight: "bold" }}>{forexTax}%</span>
                </div>
                <button className="btn" onClick={() => handlePostAction({ action: "SET_TAX_RATES", miningTax, tradeTax, forexTax }, "SET_TAX")} style={{ background: "#0070ff", color: "#fff", fontWeight: "bold", padding: "10px", width: "fit-content" }}>💾 Зберегти Податки</button>
              </div>
            ) : (
              <>
                <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "0 0 1rem" }}>
                  Встановлюються Президентом залежно від ідеології та макроекономічного стану країни.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1rem" }}>
                  <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Податок на видобуток Dirt</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#000" }}>{budget?.dirtMiningTax || 2.0}%</div>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🤝 Торгове мито P2P ринку</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#000" }}>{budget?.p2pTradeTax || 1.5}%</div>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🌍 Експортне мито FOREX ($/€)</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#000" }}>{budget?.forexTax || 3.0}%</div>
                  </div>
                </div>
              </>
            )}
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
                      onClick={() => handlePostAction({ action: "FUND_PROJECT", projectId: proj.id, amount: 1000 }, `FUND_${proj.id}`)}
                      disabled={actionLoading === `FUND_${proj.id}`}
                      style={{ width: "100%", fontSize: "0.85rem", fontWeight: "900" }}
                    >
                      💰 Внести 1,000 Dirt (Громадянський Внесок)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------- TAB 4: ВИБОРИ ПРЕЗИДЕНТА (ELECTIONS) ------------------- */}
      {activeTab === "ELECTIONS" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>🗳️ Вибори Президента</h3>
          <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
            Етап виборів: <b>{gov?.electionPhase}</b>
          </p>

          {gov?.electionPhase === "REGISTRATION" && (
            <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center", border: "2px solid #16a34a" }}>
              <h4 style={{ margin: "0 0 10px" }}>Реєстрація Кандидатів Відкрита!</h4>
              <button className="btn" onClick={() => setShowRegModal(true)} style={{ background: "#16a34a", color: "#fff", fontWeight: "bold", padding: "10px 20px" }}>Балотуватися (10,000 Dirt)</button>
              
              {showRegModal && (
                <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, textAlign: "left" }}>
                  <div className="glass-panel" style={{ background: "#fff", padding: "2rem", width: "400px", maxWidth: "90%", borderRadius: "16px", color: "#000" }}>
                    <h3 style={{ margin: "0 0 1rem" }}>📝 Анкета Кандидата</h3>
                    
                    <div style={{ marginBottom: "1rem" }}>
                      <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Емодзі / Аватар:</label>
                      <input className="input" value={candAvatar} onChange={e => setCandAvatar(e.target.value)} maxLength={5} placeholder="👔" />
                    </div>
                    
                    <div style={{ marginBottom: "1rem" }}>
                      <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Ідеологія (Доктрина):</label>
                      <select className="input" value={candDoctrine} onChange={e => setCandDoctrine(e.target.value)}>
                        <option value="POPULIST">Популіст (Народна Підтримка)</option>
                        <option value="TECHNOCRAT">Технократ (Оптимізація та Ефективність)</option>
                        <option value="HAWK">Яструб (Військова Диктатура)</option>
                        <option value="GREEN_ECO">Зелені (Екологія)</option>
                        <option value="LAISSEZ_FAIRE">Вільний Ринок (Мінімум регуляцій)</option>
                        <option value="PROTECTIONIST">Протекціоніст (Захист вітчизняного виробника)</option>
                        <option value="ANCAP">Анкап (Приватизація всього)</option>
                      </select>
                    </div>

                    <div style={{ marginBottom: "1rem" }}>
                      <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Назва Партії / Гасло Доктрини:</label>
                      <input className="input" value={candDoctrineTitle} onChange={e => setCandDoctrineTitle(e.target.value)} maxLength={30} />
                    </div>

                    <div style={{ marginBottom: "1.5rem" }}>
                      <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>Маніфест (Ваша обіцянка виборцям):</label>
                      <textarea className="input" value={candManifesto} onChange={e => setCandManifesto(e.target.value)} rows={3} maxLength={150} />
                    </div>

                    <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                      <button className="btn" onClick={() => setShowRegModal(false)} style={{ background: "#94a3b8" }}>Скасувати</button>
                      <button className="btn" onClick={() => {
                        setShowRegModal(false);
                        handlePostAction({ action: "REGISTER_CANDIDATE", avatar: candAvatar, doctrine: candDoctrine, doctrineTitle: candDoctrineTitle, manifesto: candManifesto }, "REG_CAND");
                      }} style={{ background: "#16a34a" }}>Подати Кандидатуру</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1.2rem", marginTop: "0.5rem" }}>
            {candidates.map((cand) => (
              <div key={cand.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px", textAlign: "center" }}>
                <div style={{ fontSize: "3rem", marginBottom: "4px" }}>{cand.avatar}</div>
                <h4 style={{ margin: 0, color: "#000", fontWeight: "900" }}>{cand.name} {cand.isAI && "🤖"}</h4>
                <div style={{ fontSize: "0.8rem", color: "#0369a1", fontWeight: "bold", margin: "4px 0" }}>
                  {cand.doctrineTitle}
                </div>
                <p style={{ fontSize: "0.82rem", color: "#475569", fontStyle: "italic", margin: "6px 0 12px" }}>
                  "{cand.manifesto}"
                </p>
                <div style={{ fontSize: "0.85rem", color: "#64748b", margin: "4px 0" }}>
                  Фонд кампанії: <b>{cand.campaignFund || 0} Dirt</b>
                </div>
                {!cand.isAI && <div style={{ fontSize: "0.85rem", color: "#64748b", margin: "4px 0" }}>Застава: {cand.deposit || 0} Dirt</div>}

                {gov?.electionPhase === "CAMPAIGNING" && (
                  <button className="btn" onClick={() => {
                    const amt = prompt("Сума пожертви (100-5000):");
                    if(amt) handlePostAction({ action: "DONATE_CAMPAIGN", candidateId: cand.id, amount: Number(amt) }, `DONATE_${cand.id}`);
                  }} style={{ width: "100%", fontWeight: "900", marginTop: "10px", background: "#0070ff", color: "#fff" }}>💰 Пожертвувати</button>
                )}

                {gov?.electionPhase === "VOTING" && (
                  <>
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
                  </>
                )}
              </div>
            ))}
          </div>
          {gov?.electionPhase === "VOTING" && (
             <div style={{ marginTop: "10px", fontSize: "1rem", fontWeight: "bold" }}>
               👥 Явка: {gov?.lastElectionTurnout || 0}%
             </div>
          )}
        </div>
      )}

      {/* ------------------- TAB 4.5: ІСТОРІЯ ВИБОРІВ (HISTORY) ------------------- */}
      {activeTab === "HISTORY" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ margin: 0, color: "#000", fontWeight: "900" }}>📜 Історія Виборів</h3>
          <div style={{ display: "grid", gap: "1rem" }}>
            {(data?.electionHistory || []).map((hist: any) => (
              <div key={hist.id} className="glass-panel" style={{ padding: "1.2rem", background: "#f8fafc", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h4 style={{ margin: 0, color: "#0070ff" }}>🏆 Переможець: {hist.winnerName}</h4>
                    <div style={{ fontSize: "0.85rem", color: "#475569", marginTop: "4px" }}>Доктрина: <b>{hist.winnerDoctrine}</b></div>
                    <div style={{ fontSize: "0.85rem", color: "#475569", marginTop: "4px" }}>Голосів: {hist.winnerVotes} / {hist.totalVotes}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Явка: {hist.turnoutPercentage}%</div>
                    {hist.wasRunoff && <div style={{ fontSize: "0.75rem", background: "#fef08a", padding: "2px 6px", borderRadius: "4px", marginTop: "4px" }}>🔄 Другий тур</div>}
                    <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "4px" }}>{new Date(hist.endedAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            ))}
            {(!data?.electionHistory || data.electionHistory.length === 0) && (
              <div style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>Історія виборів порожня.</div>
            )}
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
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <h4 style={{ margin: 0, color: decree.isVetoed ? "#be123c" : "#0070ff", fontWeight: "900", fontSize: "1.15rem" }}>
                        {decree.title}
                      </h4>
                      <span style={{ fontSize: "0.75rem", padding: "2px 8px", borderRadius: "8px", background: decree.isActive ? "#dcfce7" : "#f1f5f9", color: decree.isActive ? "#15803d" : "#64748b", fontWeight: "bold" }}>
                        {decree.isActive ? "✅ Активний" : "⏳ Неактивний"}
                      </span>
                    </div>
                    <p style={{ margin: "6px 0", color: "#334155", fontSize: "0.92rem" }}>Ефект: <b>{decree.effectType}</b> ({decree.description})</p>
                    <p style={{ margin: "0 0 6px", color: "#64748b", fontSize: "0.85rem" }}>Видано: {decree.issuedByUserId ? "Гравцем" : "ШІ"}</p>
                    <div style={{ fontSize: "0.85rem", fontWeight: "bold", color: "#be123c" }}>
                      🚫 Проголосувало ПРОТИ: {decree.vetoVotesCount} з {decree.totalPlayers} місць у Парламенті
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
            {activeDecrees.length === 0 && (
              <div style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>Активних декретів наразі немає.</div>
            )}
          </div>
        </div>
      )}

      {/* ------------------- TAB 6: НАДЗВИЧАЙНИЙ СТАН ТА ІМПІЧМЕНТ (EMERGENCY) ------------------- */}
      {activeTab === "EMERGENCY" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Стан безпеки країни */}
          <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
            <h3 style={{ margin: "0 0 0.8rem", color: "#000", fontWeight: "900" }}>🚨 Поточний Стан Безпеки & Особливі Режими</h3>
            <p style={{ color: "#475569", fontSize: "0.88rem", margin: "0 0 1rem" }}>
              Запроваджується Автономним ШІ-Президентом у момент економічних криз або воєнних загроз для захисту фортець і банків на 60 хвилин.
            </p>

            <div style={{ padding: "1rem", borderRadius: "12px", background: budget?.emergencyState ? "#ffe4e6" : "#dcfce7", border: budget?.emergencyState ? "1px solid #be123c" : "1px solid #15803d" }}>
              <div style={{ fontWeight: "900", fontSize: "1.1rem", color: budget?.emergencyState ? "#be123c" : "#15803d" }}>
                {budget?.emergencyState === "MARTIAL"
                  ? "🚨 ВОЄННИЙ СТАН (Запроваджено ШІ-Президентом)"
                  : budget?.emergencyState === "ECONOMIC"
                  ? "⚠️ НАДЗВИЧАЙНИЙ ЕКОНОМІЧНИЙ СТАН (Запроваджено ШІ-Президентом)"
                  : "🟢 МИРНИЙ СТАН (Особливих режимів не введено)"}
              </div>
              <div style={{ fontSize: "0.82rem", color: "#475569", marginTop: "4px" }}>
                {budget?.emergencyEndsAt
                  ? `Діє до: ${new Date(budget.emergencyEndsAt).toLocaleString()}`
                  : "Усі економічні та воєнні інститути працюють у штатному режимі."}
              </div>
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
