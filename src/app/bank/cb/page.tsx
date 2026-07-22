"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function CentralBankDashboardPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchCbData = async () => {
    try {
      const res = await fetch("/api/bank/cb");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCbData();
    const interval = setInterval(fetchCbData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <WormLoader text="Завантаження Монетарного Дашборду ЦБ..." />;

  const cb = data?.cbState;
  const sys = data?.systemState;
  const m = data?.moneySupply;
  const interventions: any[] = data?.interventions || [];
  const sanctions: any[] = data?.sanctions || [];

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1100px", margin: "0 auto", padding: "1rem" }}>
      
      <a href="/bank" className="btn btn-secondary" style={{ marginBottom: "1.2rem", display: "inline-block", fontSize: "0.85rem", fontWeight: "bold" }}>
        ← Повернутися до Головної Сторінки Банку
      </a>
      <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "20px", marginBottom: "1.8rem" }}>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            width: "90px", height: "90px", borderRadius: "50%", background: "#eff6ff",
            border: "3px solid #0070ff", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "3.5rem", boxShadow: "0 0 25px rgba(0,112,255,0.25)"
          }}>
            🏛️
          </div>

          <div style={{ flex: 1, minWidth: "280px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ background: "#0070ff", color: "#fff", padding: "4px 12px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "900" }}>
                🏛️ ЦЕНТРАЛЬНИЙ БАНК КРАЇНИ (ЦБ)
              </span>
              <h1 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "2rem" }}>Монетарна Політика & ЗВР</h1>
            </div>

            <p style={{ margin: "6px 0 0", color: "#475569", fontSize: "0.95rem", fontWeight: "600" }}>
              Головний регулятор національної валюти Dirt, курсу USD/EUR та банківського нагляду.
            </p>
          </div>

          {/* 📈 Облікова Ставка за Правилом Тейлора */}
          <div style={{ background: "#eff6ff", padding: "1.2rem", borderRadius: "16px", border: "1px solid #0070ff", textAlign: "center", minWidth: "180px" }}>
            <div style={{ fontSize: "0.8rem", color: "#0369a1", fontWeight: "bold" }}>📈 Облікова Ставка ЦБ</div>
            <div style={{ fontSize: "2.4rem", fontWeight: "900", color: "#0070ff" }}>
              {cb?.keyRate}%
            </div>
            <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: "bold", marginTop: "2px" }}>
              Таргет Інфляції: {cb?.targetInflation}% (Правило Тейлора)
            </div>
          </div>
        </div>

        {/* 💵 ЗОЛОТОВАЛЮТНІ РЕЗЕРВИ (ЗВР) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem", marginTop: "1.5rem", paddingTop: "1.5rem", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💰 Власний Баланс Dirt ЦБ</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#0284c7" }}>
              {Math.round(cb?.dirtReserves || 100000).toLocaleString()} Dirt
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🌐 Загальний ВВП Країни</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#0070ff" }}>
              {Math.round(m?.m2 || 250000).toLocaleString()} Dirt
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💵 Резерв USD у ЗВР</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#047857" }}>
              ${Math.round(cb?.usdReserves || 0).toLocaleString()} USD
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💶 Резерв EUR у ЗВР</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#0369a1" }}>
              €{Math.round(cb?.eurReserves || 0).toLocaleString()} EUR
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏦 Норматив RRR%</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#000" }}>
              {cb?.rrrPercentage}%
            </div>
          </div>

          <div style={{ background: "#f0fdf4", padding: "14px", borderRadius: "14px", border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: "0.8rem", color: "#047857", fontWeight: "bold" }}>⛏️ Видобуток Резервних Черв'яків ЦБ</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#047857" }}>
              +{data?.cbWormsHashRate || 0} Dirt/хв
            </div>
            <div style={{ fontSize: "0.75rem", color: "#15803d", marginTop: "2px" }}>
              {data?.cbWormsCount || 0} черв'яків у ЗВР майнять у Власний Капітал ЦБ
            </div>
          </div>
        </div>
      </div>

      {/* 🏛️ СТАН ДЕРЖАВНОЇ КАЗНИ ТА ФОНДІВ */}
      <h2 style={{ color: "#000", fontWeight: "900", marginBottom: "1rem" }}>🏛️ Стан Державної Казни та Галузевих Фондів</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.8rem" }}>
        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #047857", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏛️ Головна Казна Країни</div>
          <div style={{ fontSize: "1.5rem", fontWeight: "900", color: "#047857", marginTop: "4px" }}>
            {Math.round(data?.stateBudget?.treasury || 100000).toLocaleString()} Dirt
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px" }}>Податок видобутку: {data?.stateBudget?.dirtMiningTax || 2.0}%</div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #00ffaa", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⚡ Фонд Майнінгу</div>
          <div style={{ fontSize: "1.5rem", fontWeight: "900", color: "#00b377", marginTop: "4px" }}>
            {Math.round(data?.stateBudget?.miningFund || 25000).toLocaleString()} Dirt
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px" }}>Динамічні субсидії майнерам</div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #be123c", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🦅 Фонд Оборони</div>
          <div style={{ fontSize: "1.5rem", fontWeight: "900", color: "#be123c", marginTop: "4px" }}>
            {Math.round(data?.stateBudget?.defenseFund || 25000).toLocaleString()} Dirt
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px" }}>Оборона секторів та гарнізонів</div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", borderLeft: "4px solid #ffb000", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>📢 Соціальний Фонд</div>
          <div style={{ fontSize: "1.5rem", fontWeight: "900", color: "#d97706", marginTop: "4px" }}>
            {Math.round(data?.stateBudget?.socialFund || 25000).toLocaleString()} Dirt
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "4px" }}>Допомога новачків та субсидії</div>
        </div>
      </div>

      {/* 📊 ГРОШОВІ АГРЕГАТИ M0, M1, M2 */}
      <h2 style={{ color: "#000", fontWeight: "900", marginBottom: "1rem" }}>📊 Грошові Агрегати Монетарної Бази</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.2rem", marginBottom: "1.8rem" }}>
        
        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💵 Агрегат M0 (Чиста Готівка & Казна)</div>
          <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#0070ff", marginTop: "4px" }}>
            {Math.round(m?.m0 || 0).toLocaleString()} Dirt
          </div>
          <p style={{ fontSize: "0.78rem", color: "#64748b", margin: "6px 0 0" }}>Сума лишкових балансів усіх гравців та Державної Казни.</p>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>🏦 Агрегат M1 (M0 + Депозити)</div>
          <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#047857", marginTop: "4px" }}>
            {Math.round(m?.m1 || 0).toLocaleString()} Dirt
          </div>
          <p style={{ fontSize: "0.78rem", color: "#64748b", margin: "6px 0 0" }}>Включає ліквідні банківські резерви та поточні рахунки.</p>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "14px" }}>
          <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>📜 Агрегат M2 (M1 + Облігації)</div>
          <div style={{ fontSize: "1.6rem", fontWeight: "900", color: "#6b21a8", marginTop: "4px" }}>
            {Math.round(m?.m2 || 0).toLocaleString()} Dirt
          </div>
          <p style={{ fontSize: "0.78rem", color: "#64748b", margin: "6px 0 0" }}>Повна монетарна маса з урахуванням випущених Облігацій.</p>
        </div>

      </div>

      {/* 💱 ЖУРНАЛ ВАЛЮТНИХ ІНТЕРВЕНЦІЙ ЦБ */}
      <h2 style={{ color: "#000", fontWeight: "900", marginBottom: "1rem" }}>💱 Валютні Інтервенції ЦБ на FOREX</h2>
      {interventions.length === 0 ? (
        <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center", color: "#64748b", marginBottom: "1.8rem" }}>
          Валютних інтервенцій поки не проводилося. Курс у межах стабільного діапазону.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "1.8rem" }}>
          {interventions.map((item) => (
            <div key={item.id} className="glass-panel" style={{ padding: "1rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              <div>
                <b style={{ color: "#0070ff", fontSize: "0.95rem" }}>
                  {item.type === "SELL_USD" && `📉 Продаж USD зі ЗВР ($${item.amount.toLocaleString()})`}
                  {item.type === "BUY_USD" && `📈 Викуп USD у ЗВР ($${item.amount.toLocaleString()})`}
                  {item.type === "STABILIZE_USD" && `⚡ Екстрена Монетарна Інтервенція USD ($${item.amount.toLocaleString()})`}
                  {item.type === "SELL_EUR" && `📉 Продаж EUR зі ЗВР (€${item.amount.toLocaleString()})`}
                  {item.type === "BUY_EUR" && `📈 Викуп EUR у ЗВР (€${item.amount.toLocaleString()})`}
                  {item.type === "STABILIZE_EUR" && `⚡ Екстрена Монетарна Інтервенція EUR (€${item.amount.toLocaleString()})`}
                </b>
                <p style={{ margin: "2px 0", fontSize: "0.85rem", color: "#334155" }}>{item.reason}</p>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>📅 {new Date(item.createdAt).toLocaleString()}</span>
              </div>

              <div style={{ fontSize: "0.9rem", fontWeight: "900", color: "#000" }}>
                Курс під час дії: {item.rateAtIntervention} Dirt/{item.currency === "EUR" ? "€" : "$"}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 🚨 БАНКІВСЬКИЙ НАГЛЯД ТА ШТРАФИ */}
      <h2 style={{ color: "#000", fontWeight: "900", marginBottom: "1rem" }}>🚨 Банківський Нагляд ЦБ та Санкції</h2>
      {sanctions.length === 0 ? (
        <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center", color: "#15803d", background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
          🟢 Усі комерційні банки дотримуються нормативу обов'язкових резервів (RRR 10%). Порушень не виявлено.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {sanctions.map((s) => (
            <div key={s.id} className="glass-panel" style={{ padding: "1rem", background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: "12px" }}>
              <b style={{ color: "#be123c", fontSize: "0.95rem" }}>⚠️ Санкція ЦБ проти банку "{s.bankName}"</b>
              <p style={{ margin: "2px 0", fontSize: "0.85rem", color: "#334155" }}>{s.reason}</p>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>📅 {new Date(s.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
