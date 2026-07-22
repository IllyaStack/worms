"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function AgencyPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ratings" | "forecasts" | "feasibility" | "insurance">("ratings");
  const [insuringSectorId, setInsuringSectorId] = useState<string | null>(null);

  const fetchAgencyData = async () => {
    try {
      const res = await fetch("/api/agency");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchAgencyData();
    const interval = setInterval(fetchAgencyData, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleBuyInsurance = async (sectorId: string) => {
    setInsuringSectorId(sectorId);
    try {
      const res = await fetch("/api/agency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "BUY_SECTOR_INSURANCE", sectorId })
      });
      const d = await res.json();
      alert(d.message);
      fetchAgencyData();
    } catch {
      alert("Помилка оформлення страховки");
    } finally {
      setInsuringSectorId(null);
    }
  };

  const user = data?.user;
  const bankRatings: any[] = data?.bankRatings || [];
  const forecast = data?.forecast;
  const sectorStudies: any[] = data?.sectorStudies || [];
  const userPolicies: any[] = data?.userPolicies || [];

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      {/* Хедер */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ color: "#000000", margin: 0, fontSize: "1.85rem", fontWeight: "900" }}>
          🏢 Агентство Оцінки Фінансових Ризиків, Рейтингів та Консалтингу
        </h1>
        <p style={{ color: "#334155", marginTop: "4px", fontSize: "0.95rem", fontWeight: "600" }}>
          Незалежний аналітичний хаб (S&P / Moody's + Advisory). Оцінка кредитного рейтингу, AI-прогнозування курсів, аналіз секторів землі та страхування активів.
        </p>
      </div>

      {/* Вкладки */}
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "1.8rem" }}>
        <button className={`btn ${tab === "ratings" ? "" : "btn-secondary"}`} onClick={() => setTab("ratings")} style={{ fontWeight: "900" }}>
          🏆 Кредитні Рейтинги & Скоринг
        </button>
        <button className={`btn ${tab === "forecasts" ? "" : "btn-secondary"}`} onClick={() => setTab("forecasts")} style={{ fontWeight: "900" }}>
          📊 AI-Прогнози & Індекси (WIX-30)
        </button>
        <button className={`btn ${tab === "feasibility" ? "" : "btn-secondary"}`} onClick={() => setTab("feasibility")} style={{ fontWeight: "900" }}>
          💼 Аналіз Секторів (Feasibility Study)
        </button>
        <button className={`btn ${tab === "insurance" ? "" : "btn-secondary"}`} onClick={() => setTab("insurance")} style={{ fontWeight: "900" }}>
          🧯 Страхування Активів ({userPolicies.length})
        </button>
      </div>

      {loading ? (
        <WormLoader text="Обчислення фінансових рейтингів та ризиків ринку..." />
      ) : (
        <>
          {/* === 🏆 ВКТАДКА 1: КРЕДИТНІ РЕЙТИНГИ ТА СКОРИНГ === */}
          {tab === "ratings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              {/* Персональний Кредитний Скоринг Гравця */}
              <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                  <div>
                    <h3 style={{ margin: 0, color: "#000000", fontWeight: "900" }}>💳 Ваш Персональний Кредитний Скоринг</h3>
                    <p style={{ margin: "4px 0 0", fontSize: "0.88rem", color: "#475569", fontWeight: "600" }}>
                      Розраховується на основі вчасно погашених кредитів, наявних активів та обсягу видобутку Dirt.
                    </p>
                  </div>
                  <div style={{ background: "#e6fff5", border: "2px solid #00cc88", padding: "10px 20px", borderRadius: "14px", textAlign: "center" }}>
                    <div style={{ fontSize: "0.8rem", color: "#047857", fontWeight: "bold" }}>Кредитний балл</div>
                    <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#000000" }}>
                      {user?.creditScore || 720} / 850
                    </div>
                    <span style={{ fontSize: "0.75rem", background: "#00cc88", color: "#fff", padding: "2px 8px", borderRadius: "8px", fontWeight: "bold" }}>
                      Рейтинг AAA (Наднадійний)
                    </span>
                  </div>
                </div>
              </div>

              {/* Таблиця Кредитних Рейтингів Банків */}
              <div>
                <h3 style={{ color: "#000000", fontWeight: "900", margin: "0 0 1rem" }}>🏦 Офіційні Кредитні Рейтинги Банків Гравців</h3>
                {bankRatings.length === 0 ? (
                  <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
                    Жоден комерційний банк ще не відкрився.
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.2rem" }}>
                    {bankRatings.map((b: any) => (
                      <div key={b.id} className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: `2px solid ${b.analysis.badgeColor}`, borderRadius: "18px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                          <h4 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "1.15rem" }}>🏦 {b.name}</h4>
                          <span style={{ background: b.analysis.badgeColor, color: "#ffffff", padding: "3px 10px", borderRadius: "10px", fontWeight: "900", fontSize: "0.85rem" }}>
                            Рейтинг {b.analysis.rating}
                          </span>
                        </div>

                        <div style={{ fontSize: "0.85rem", color: "#475569", fontWeight: "700", marginBottom: "0.8rem" }}>
                          Власник: 👤 {b.owner?.username || "Система"} | Кредитів видано: {b.loans?.length || 0}
                        </div>

                        <div style={{ fontSize: "0.88rem", background: "#f8fafc", padding: "10px", borderRadius: "10px", color: "#000000", fontWeight: "800" }}>
                          <div>Резерв Балансу: <b>{Math.floor(b.reserve).toLocaleString()} Dirt</b></div>
                          <div>Рівень Ризику: <b style={{ color: b.analysis.badgeColor }}>{b.analysis.riskLevel}</b></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* === 📊 ВКТАДКА 2: AI-ПРОГНОЗИ ТА ІНДЕКСИ === */}
          {tab === "forecasts" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              {/* Фінансові Індекси Ризику */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.2rem" }}>
                <div className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "18px" }}>
                  <span style={{ fontSize: "0.82rem", color: "#0369a1", fontWeight: "900" }}>📈 Індекс Черв'ячного Ринку WIX-30</span>
                  <div style={{ fontSize: "1.8rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                    {data?.wix30Index || 450} pts
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600" }}>Середня оціночна вартість бійців ринку</span>
                </div>

                <div className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: "2px solid #a000ff", borderRadius: "18px" }}>
                  <span style={{ fontSize: "0.82rem", color: "#7e22ce", fontWeight: "900" }}>🗺️ Індекс Нерухомості Секторів (LVI)</span>
                  <div style={{ fontSize: "1.8rem", fontWeight: "900", color: "#000000", marginTop: "4px" }}>
                    {data?.lviLandIndex || 1800} pts
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600" }}>Середня цінність утримання земель</span>
                </div>

                <div className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: "2px solid #ffb000", borderRadius: "18px" }}>
                  <span style={{ fontSize: "0.82rem", color: "#b45309", fontWeight: "900" }}>⚠️ Макроекономічний Індекс Клімату</span>
                  <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#000000", marginTop: "8px" }}>
                    {forecast?.riskIndexText}
                  </div>
                </div>
              </div>

              {/* AI Прогнозування на наступні 15-30 Тіків */}
              <div className="glass-panel" style={{ padding: "1.6rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 1rem", color: "#000000", fontWeight: "900" }}>🤖 AI-Прогноз Курсів на 15–30 Тіків Наперед</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.82rem", color: "#475569", fontWeight: "bold" }}>Прогноз тренду USD</div>
                    <div style={{ fontSize: "1.2rem", fontWeight: "900", color: forecast?.usdTrend === "UP" ? "#be123c" : "#047857", marginTop: "4px" }}>
                      {forecast?.usdTrend === "UP" ? "📈 Очікується зростання до ~" + forecast?.usdForecastPrice + " Dirt" : "📉 Очікується зниження / Зміцнення Dirt"}
                    </div>
                  </div>

                  <div style={{ background: "#f8fafc", padding: "12px 16px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                    <div style={{ fontSize: "0.82rem", color: "#475569", fontWeight: "bold" }}>Прогноз Ставки ЦБ</div>
                    <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#0369a1", marginTop: "4px" }}>
                      🎯 Прогнозована ставка: ~{forecast?.keyRateForecast?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === 💼 ВКТАДКА 3: ОЦІНКА СЕКТОРІВ (FEASIBILITY STUDY) === */}
          {tab === "feasibility" && (
            <div>
              <h3 style={{ color: "#000000", fontWeight: "900", margin: "0 0 1rem" }}>💼 Feasibility Study: Оцінка Доходності та Ризиків Секторів</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.2rem" }}>
                {sectorStudies.map((sec: any) => (
                  <div key={sec.id} className="glass-panel" style={{ padding: "1.4rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                      <span style={{ fontSize: "0.8rem", color: "#000", fontWeight: "900" }}>{sec.code}</span>
                      <span style={{ fontSize: "0.78rem", background: "#f1f5f9", color: "#0f172a", padding: "2px 8px", borderRadius: "6px", fontWeight: "bold" }}>
                        Володар: {sec.ownerCoalition}
                      </span>
                    </div>

                    <h4 style={{ margin: "0 0 0.4rem", color: "#000000", fontWeight: "900", fontSize: "1.15rem" }}>{sec.name}</h4>

                    <div style={{ fontSize: "0.85rem", color: "#000000", fontWeight: "800", display: "flex", flexDirection: "column", gap: "4px", marginTop: "0.8rem" }}>
                      <div>Загальна Оборона (Фортеця + Гарнізон): <b style={{ color: "#0369a1" }}>🛡️ {sec.totalDefense} DEF</b></div>
                      <div>Рівень Вразливості: <b style={{ color: sec.attackRiskScore.includes("ВИСОКА") ? "#be123c" : "#047857" }}>{sec.attackRiskScore}</b></div>
                      <div>Оціночна ROI Доходність: <b style={{ color: "#b45309" }}>🎁 ~{sec.roiEstimate} Dirt/хв</b></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === 🧯 ВКТАДКА 4: СТРАХУВАННЯ АКТИВІВ === */}
          {tab === "insurance" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
              <div className="glass-panel" style={{ padding: "1.6rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "18px" }}>
                <h3 style={{ margin: "0 0 0.5rem", color: "#000000", fontWeight: "900" }}>🧯 Оформлення Страховки Гарнізону Сектора</h3>
                <p style={{ fontSize: "0.9rem", color: "#334155", fontWeight: "600", margin: "0 0 1.2rem", lineHeight: "1.5" }}>
                  Страховий поліс гарантує виплату компенсації **5,000 Dirt (70% вартості загіну)**, якщо ворожа коаліція захопить ваш сектор! Ціна поліса: **1,000 Dirt** (термін дії 1 година).
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
                  {sectorStudies.map((sec: any) => (
                    <div key={sec.id} style={{ background: "#f8fafc", padding: "12px", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
                      <b style={{ color: "#000", fontSize: "0.95rem" }}>{sec.name} ({sec.code})</b>
                      <div style={{ fontSize: "0.8rem", color: "#64748b", margin: "4px 0 8px" }}>Володар: {sec.ownerCoalition}</div>
                      <button
                        onClick={() => handleBuyInsurance(sec.id)}
                        disabled={insuringSectorId === sec.id}
                        className="btn"
                        style={{ width: "100%", padding: "6px", fontSize: "0.82rem", background: "#00cc88", color: "#fff", fontWeight: "bold" }}
                      >
                        {insuringSectorId === sec.id ? "⏳..." : "🛡️ Оформити Страховку (1,000 Dirt)"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Активні Поліси Гравця */}
              <div>
                <h3 style={{ color: "#000000", fontWeight: "900", margin: "0 0 1rem" }}>📋 Ваші Активні Страхові Поліси ({userPolicies.length})</h3>
                {userPolicies.length === 0 ? (
                  <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "#64748b" }}>
                    У вас немає активних страхових полісів.
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
                    {userPolicies.map((pol: any) => (
                      <div key={pol.id} className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "2px solid #00cc88", borderRadius: "14px" }}>
                        <b style={{ color: "#000" }}>🛡️ Поліс Гарнізону: {pol.sector?.name || 'Сектор'}</b>
                        <div style={{ fontSize: "0.82rem", color: "#047857", fontWeight: "bold", marginTop: "4px" }}>
                          Страхове Покриття: 5,000 Dirt
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "4px" }}>
                          Дійсний до: {new Date(pol.expiresAt).toLocaleTimeString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
