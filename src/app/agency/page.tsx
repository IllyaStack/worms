"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AgencyPage() {
  const [data, setData] = useState<{
    inflationRisk: number;
    usdRate: number;
    eurRate: number;
    keyRate: number;
    gdp: number;
    warnings: string[];
    recommendations: string[];
  } | null>(null);

  const fetchAgencyData = async () => {
    try {
      const res = await fetch("/api/agency");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchAgencyData();
    const interval = setInterval(fetchAgencyData, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="container">
      <h2>🛡️ Агентство Оцінки Фінансових Ризиків та Консалтингу</h2>
      <p style={{ color: "var(--text-muted)" }}>
        Аналітичний центр оцінки інфляції, ризиків прострочки кредитів та оптимізації витрат утримання організацій.
      </p>

      {data ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginTop: "2rem" }}>
          {/* Індикатор Ризику Інфляції */}
          <div className="glass-panel" style={{ padding: "2rem", border: data.inflationRisk > 60 ? "2px solid var(--rarity-boss)" : "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>📈 Рівень Інфляційного Ризику Ринку</h3>
              <span style={{ fontSize: "1.5rem", fontWeight: "bold", color: data.inflationRisk > 60 ? "var(--rarity-boss)" : "var(--primary)" }}>
                {data.inflationRisk}%
              </span>
            </div>

            <div style={{ width: "100%", height: "12px", background: "rgba(0,0,0,0.08)", borderRadius: "6px", overflow: "hidden", marginTop: "1rem" }}>
              <div
                style={{
                  width: `${data.inflationRisk}%`,
                  height: "100%",
                  background: data.inflationRisk > 60 ? "var(--rarity-boss)" : "var(--primary)",
                  transition: "width 0.5s ease"
                }}
              />
            </div>
          </div>

          {/* Макроекономічні Показники */}
          <div className="grid">
            <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>🌐 Загальний ВВП (GDP)</span>
              <h2 style={{ color: "var(--primary)", margin: "0.4rem 0" }}>{Math.floor(data.gdp)} Dirt</h2>
            </div>

            <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>🏛️ Облікова Ставка ЦБ</span>
              <h2 style={{ color: "var(--secondary)", margin: "0.4rem 0" }}>{data.keyRate.toFixed(1)}%</h2>
            </div>

            <div className="glass-panel" style={{ padding: "1.5rem", textAlign: "center" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>🇺🇸 Курс USD / 🇪🇺 EUR</span>
              <h2 style={{ color: "var(--primary)", margin: "0.4rem 0" }}>
                ${data.usdRate.toFixed(1)} / €{data.eurRate.toFixed(1)}
              </h2>
            </div>
          </div>

          {/* Застереження та Ризики */}
          {data.warnings.length > 0 && (
            <div className="glass-panel" style={{ padding: "2rem", borderLeft: "5px solid var(--rarity-boss)" }}>
              <h3 style={{ color: "var(--rarity-boss)" }}>🚨 Попередження та Критичні Ризики</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", marginTop: "1rem" }}>
                {data.warnings.map((w, idx) => (
                  <div key={idx} style={{ padding: "10px", background: "rgba(255,0,0,0.05)", borderRadius: "6px", fontWeight: "bold" }}>
                    {w}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Рекомендації Аналітиків */}
          <div className="glass-panel" style={{ padding: "2rem", borderLeft: "5px solid var(--primary)" }}>
            <h3 style={{ color: "var(--primary)" }}>💡 Поради Аналітичного Агентства</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", marginTop: "1rem" }}>
              {data.recommendations.map((r, idx) => (
                <div key={idx} style={{ padding: "10px", background: "rgba(0,128,0,0.05)", borderRadius: "6px" }}>
                  {r}
                </div>
              ))}
            </div>
          </div>

          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <Link href="/guide" className="btn btn-secondary">
              📖 Детальний Довідник: "Як працює Економіка та Ризики"
            </Link>
          </div>
        </div>
      ) : (
        <p style={{ marginTop: "2rem" }}>Завантаження аналітики ризиків...</p>
      )}
    </div>
  );
}
