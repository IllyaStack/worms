"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

interface RateData {
  usdRate: number;
  eurRate: number;
  prevUsdRate: number;
  inflationRate: number;
  moneySupply: number;
  currencyName: string;
  currencyVersion: number;
  trend: number;
  trendPct: number;
  dirtInUsd: number;
  dirtInEur: number;
  keyRate: number;
  qeActive: boolean;
  totalPrinted: number;
  reserveRatio: number;
  updatedAt: string;
  history?: Array<{ id: string; usdRate: number; eurRate: number; inflation: number; createdAt: string }>;
}

function TrendBadge({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const up = value > 0.05;
  const down = value < -0.05;
  const color = up ? "#ff4444" : down ? "#00ff88" : "#ffb000";
  const icon = up ? "▲" : down ? "▼" : "→";
  const label = up ? "зростає" : down ? "падає" : "стабільна";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      background: color + "22", color, border: `1px solid ${color}55`,
      padding: "2px 10px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold"
    }}>
      {icon} {Math.abs(value).toFixed(2)}{suffix} ({label})
    </span>
  );
}

function MiniSparkline({ data, color, height = 60, width = 180 }: {
  data: number[]; color: string; height?: number; width?: number;
}) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 4;
  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / range) * (height - pad * 2);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <polyline fill="none" stroke={color} strokeWidth="2" points={pts} />
      <circle cx={pts.split(" ").at(-1)?.split(",")[0]} cy={pts.split(" ").at(-1)?.split(",")[1]} r="3" fill={color} />
    </svg>
  );
}

export default function RatesPage() {
  const [data, setData] = useState<RateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<number>(30); // 15, 30, 60, 120 тіків
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch("/api/rates");
        if (res.ok) {
          const d: RateData = await res.json();
          setData(d);
          setLoading(false);
        }
      } catch {}
    };
    fetch_();
    const iv = setInterval(fetch_, 5000);
    return () => clearInterval(iv);
  }, []);

  if (loading || !data) return (
    <div className="container">
      <WormLoader text="Завантаження монетарних даних..." />
    </div>
  );

  const rawHistory = data.history || [];
  const selectedHistory = rawHistory.slice(-timeRange);

  const usdHistory = selectedHistory.map(h => h.usdRate);
  const eurHistory = selectedHistory.map(h => h.eurRate);
  const inflHistory = selectedHistory.map(h => h.inflation);

  const inflColor = data.inflationRate > 3 ? "#ff4444" : data.inflationRate < -1 ? "#00ff88" : "#ffb000";
  const inflIcon = data.inflationRate > 0.5 ? "📈" : data.inflationRate < -0.5 ? "📉" : "➡️";

  let threatLevel = { label: "🟢 НОРМА", color: "#00ff88", desc: "Інфляція в прийнятних межах. Ринок стабільний." };
  if (data.qeActive) threatLevel = { label: "🔵 QE АКТИВНЕ", color: "#0070ff", desc: "ЦБ друкує гроші для боротьби з дефляцією." };
  if (data.inflationRate > 3) threatLevel = { label: "🟡 ПОМІРНА ІНФЛЯЦІЯ", color: "#ffb000", desc: "Інфляція вище норми. ЦБ підвищує ставки." };
  if (data.inflationRate > 7) threatLevel = { label: "🟠 ВИСОКА ІНФЛЯЦІЯ", color: "#ff6600", desc: "Чорв'яки дорожчають! Вкладайте в облігації." };

  // SVG Chart Geometry
  const W = 850, H = 250, PL = 60, PR = 30, PT = 30, PB = 40;
  const allRates = [...usdHistory, ...eurHistory];
  const minR = allRates.length ? Math.max(5, Math.floor(Math.min(...allRates) - 1)) : 35;
  const maxR = allRates.length ? Math.ceil(Math.max(...allRates) + 1) : 45;

  const gx = (i: number) => PL + (i / Math.max(selectedHistory.length - 1, 1)) * (W - PL - PR);
  const gy = (v: number) => H - PB - ((v - minR) / (maxR - minR || 1)) * (H - PT - PB);

  const usdPts = selectedHistory.map((p, i) => `${gx(i)},${gy(p.usdRate)}`).join(" ");
  const eurPts = selectedHistory.map((p, i) => `${gx(i)},${gy(p.eurRate)}`).join(" ");

  // Пошук піків (Min/Max) USD та EUR
  let maxUsdIdx = 0, minUsdIdx = 0;
  let maxEurIdx = 0, minEurIdx = 0;
  usdHistory.forEach((v, i) => {
    if (v > usdHistory[maxUsdIdx]) maxUsdIdx = i;
    if (v < usdHistory[minUsdIdx]) minUsdIdx = i;
  });
  eurHistory.forEach((v, i) => {
    if (v > eurHistory[maxEurIdx]) maxEurIdx = i;
    if (v < eurHistory[minEurIdx]) minEurIdx = i;
  });

  // БІЛЬШЕ ЧИСЕЛ НА ОСІ Y (6 кроків горизонтальних ліній)
  const yTicksCount = 6;
  const yTicks = Array.from({ length: yTicksCount }, (_, idx) => {
    const val = minR + (idx / (yTicksCount - 1)) * (maxR - minR);
    return Math.round(val * 10) / 10;
  });

  const activePoint = hoverIndex !== null && selectedHistory[hoverIndex] ? selectedHistory[hoverIndex] : null;

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1150px", margin: "0 auto", padding: "1.2rem" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.8rem" }}>
        <h1 style={{ margin: 0, color: "var(--primary)", fontSize: "1.8rem", fontWeight: "800" }}>
          📊 Монетарна Панель — {data.currencyName}
        </h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px", fontSize: "0.9rem" }}>
          Версія валюти: <b>v{data.currencyVersion}</b> &nbsp;|&nbsp;
          Останнє оновлення: <b>{new Date(data.updatedAt).toLocaleTimeString()}</b>
        </p>
      </div>

      {/* Threat banner */}
      <div className="glass-panel" style={{
        padding: "1.2rem 1.8rem", marginBottom: "1.8rem",
        border: `2px solid ${threatLevel.color}`,
        display: "flex", alignItems: "center", gap: "1rem", borderRadius: "16px",
        background: threatLevel.color + "11"
      }}>
        <span style={{ fontSize: "2rem" }}>{threatLevel.label.split(" ")[0]}</span>
        <div>
          <b style={{ color: threatLevel.color, fontSize: "1.1rem" }}>{threatLevel.label.slice(3)}</b>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>{threatLevel.desc}</p>
        </div>
        {data.qeActive && (
          <div style={{ marginLeft: "auto", background: "#0070ff22", border: "1px solid #0070ff", padding: "6px 14px", borderRadius: "12px", color: "#0070ff", fontWeight: "bold", fontSize: "0.85rem" }}>
            🖨️ QE: ЦБ друкує гроші
          </div>
        )}
      </div>

      {/* KPI GRID (Ідеально відцентрований сітчастий макет 3х2) */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
        gap: "1.2rem",
        marginBottom: "1.8rem"
      }}>
        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: "4px solid var(--primary)", borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🇺🇸 USD Курс</p>
          <h2 style={{ margin: "0 0 4px", color: "var(--primary)", fontSize: "1.6rem" }}>
            {data.usdRate.toFixed(2)} <span style={{ fontSize: "0.85rem" }}>{data.currencyName}</span>
          </h2>
          <TrendBadge value={data.trendPct} />
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={usdHistory} color="var(--primary)" />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: "4px solid var(--secondary)", borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🇪🇺 EUR Курс</p>
          <h2 style={{ margin: "0 0 4px", color: "var(--secondary)", fontSize: "1.6rem" }}>
            {data.eurRate.toFixed(2)} <span style={{ fontSize: "0.85rem" }}>{data.currencyName}</span>
          </h2>
          <TrendBadge value={(data.eurRate - data.prevUsdRate * 1.06) / (data.prevUsdRate * 0.01)} />
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={eurHistory} color="var(--secondary)" />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: `4px solid ${inflColor}`, borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>{inflIcon} Інфляція EMA</p>
          <h2 style={{ margin: "0 0 4px", color: inflColor, fontSize: "1.6rem" }}>
            {data.inflationRate >= 0 ? "+" : ""}{data.inflationRate.toFixed(2)}%
          </h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Показник згладжування</span>
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={inflHistory} color={inflColor} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: "4px solid #ffb000", borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🏛️ Ставка ЦБ</p>
          <h2 style={{ margin: "0 0 4px", color: "#ffb000", fontSize: "1.6rem" }}>{data.keyRate.toFixed(2)}%</h2>
          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
            {data.keyRate > 10 ? "Жорстка ставка" : "Нейтральна"}
          </span>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: "4px solid #00ffaa", borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>💰 Грошова маса</p>
          <h2 style={{ margin: "0 0 4px", color: "#00ffaa", fontSize: "1.4rem" }}>
            {Math.round(data.moneySupply).toLocaleString()} <span style={{ fontSize: "0.8rem" }}>{data.currencyName}</span>
          </h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>M2: гроші в обігу</span>
        </div>

        <div className="glass-panel" style={{ padding: "1.2rem", borderLeft: `4px solid ${data.totalPrinted > 0 ? "#ff6600" : "#555"}`, borderRadius: "14px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🖨️ QE (Надруковано)</p>
          <h2 style={{ margin: "0 0 4px", color: data.totalPrinted > 0 ? "#ff6600" : "#888", fontSize: "1.4rem" }}>
            {Math.round(data.totalPrinted).toLocaleString()} <span style={{ fontSize: "0.8rem" }}>{data.currencyName}</span>
          </h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            {data.totalPrinted > 0 ? "⚠️ ЦБ емітував нові кошти" : "✅ Емісія не проводилась"}
          </span>
        </div>
      </div>

      {/* ТОЧНА КОПІЯ ГРАФІКУ З СКРІНШОТА + БІЛЬШЕ ЧИСЕЛ НА ОСІ Y + ПОСТІЙНА ІСТОРІЯ */}
      <div className="glass-panel" style={{ padding: "2rem", marginBottom: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.25rem", color: "#000000", background: "#ffffff", padding: "6px 14px", borderRadius: "12px", fontWeight: "900", display: "inline-flex", alignItems: "center", gap: "8px" }}>
              📈 Графік Курсів (останні {selectedHistory.length} тіків)
            </h3>
            <div style={{ display: "flex", gap: "1.5rem", marginTop: "6px", fontSize: "0.88rem" }}>
              <span style={{ color: "#0070ff", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>● USD</span>
              <span style={{ color: "#a000ff", fontWeight: "bold", display: "flex", alignItems: "center", gap: "6px" }}>● EUR</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Тренд: <TrendBadge value={data.trendPct} suffix="% vs попередній тік" />
            </div>

            {/* Кнопки вибору діапазону */}
            <div style={{ display: "flex", gap: "6px", background: "rgba(0,0,0,0.4)", padding: "4px", borderRadius: "12px" }}>
              {[15, 30, 60, 120].map(cnt => (
                <button
                  key={cnt}
                  onClick={() => { setTimeRange(cnt); setHoverIndex(null); }}
                  style={{
                    padding: "6px 12px", borderRadius: "8px", fontSize: "0.8rem", fontWeight: "900", cursor: "pointer",
                    background: timeRange === cnt ? "#00d4ff" : "rgba(255,255,255,0.12)",
                    color: timeRange === cnt ? "#000000" : "#ffffff",
                    border: timeRange === cnt ? "2px solid #00d4ff" : "1px solid rgba(255,255,255,0.3)"
                  }}
                >
                  {cnt} тіків
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ПАНЕЛЬ ТУЛТІПА */}
        {activePoint && (
          <div style={{ background: "rgba(0, 112, 255, 0.15)", border: "1px solid var(--primary)", padding: "8px 14px", borderRadius: "10px", marginBottom: "1rem", fontSize: "0.85rem", display: "flex", justifyContent: "space-between", color: "#fff" }}>
            <span>⏱️ Час: <b>{new Date(activePoint.createdAt).toLocaleTimeString()}</b></span>
            <span>🇺🇸 USD: <b style={{ color: "#0070ff" }}>{activePoint.usdRate.toFixed(2)} Dirt</b></span>
            <span>🇪🇺 EUR: <b style={{ color: "#a000ff" }}>{activePoint.eurRate.toFixed(2)} Dirt</b></span>
            <span>📊 Інфляція: <b>{activePoint.inflation.toFixed(2)}%</b></span>
          </div>
        )}

        {selectedHistory.length < 2 ? (
          <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>Збираємо дані для графіку...</p>
        ) : (
          <div style={{ width: "100%", overflowX: "auto" }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
              {/* РЯД БАГАТЬОХ ГОРИЗОНТАЛЬНИХ ЗРІЗІВ ЦІНИ НА ОСІ Y (6 КРОКІВ ЧИСЕЛ) */}
              {yTicks.map(v => (
                <g key={v}>
                  <line x1={PL} y1={gy(v)} x2={W - PR} y2={gy(v)} stroke="rgba(255,255,255,0.1)" strokeDasharray="4" />
                  <text x={PL - 8} y={gy(v) + 4} textAnchor="end" fill="#cbd5e1" fontSize="11" fontWeight="bold">
                    {v.toFixed(1)}
                  </text>
                </g>
              ))}

              {/* ЛІНІЇ USD (суцільна синя) та EUR (пунктирна фіолетова) */}
              <polyline fill="none" stroke="#0070ff" strokeWidth="2.5" points={usdPts} />
              <polyline fill="none" stroke="#a000ff" strokeWidth="2.5" strokeDasharray="5" points={eurPts} />

              {/* ТОЧКИ НА КОЖЕН ТІК ТА ХВИЛИННІ ПОЗНАЧКИ ЧАСУ */}
              {selectedHistory.map((p, i) => {
                const timeLabel = new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const showTextLabel = i % Math.ceil(selectedHistory.length / 8) === 0 || i === selectedHistory.length - 1;
                return (
                  <g key={p.id || i} onMouseEnter={() => setHoverIndex(i)} style={{ cursor: "pointer" }}>
                    {showTextLabel && (
                      <text x={gx(i)} y={H - 10} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
                        {timeLabel}
                      </text>
                    )}
                    <circle cx={gx(i)} cy={gy(p.usdRate)} r="3.5" fill="#0070ff" />
                    <circle cx={gx(i)} cy={gy(p.eurRate)} r="3.5" fill="#a000ff" />
                  </g>
                );
              })}

              {/* USD Піки (Max & Min) */}
              {usdHistory.length > 0 && (
                <g>
                  <circle cx={gx(maxUsdIdx)} cy={gy(usdHistory[maxUsdIdx])} r="7" fill="none" stroke="#0070ff" strokeWidth="2" />
                  <text x={gx(maxUsdIdx)} y={gy(usdHistory[maxUsdIdx]) - 10} textAnchor="middle" fill="#0070ff" fontSize="10" fontWeight="bold">
                    USD MAX {usdHistory[maxUsdIdx].toFixed(1)}
                  </text>
                  <circle cx={gx(minUsdIdx)} cy={gy(usdHistory[minUsdIdx])} r="7" fill="none" stroke="#0070ff" strokeWidth="2" />
                  <text x={gx(minUsdIdx)} y={gy(usdHistory[minUsdIdx]) + 18} textAnchor="middle" fill="#0070ff" fontSize="10" fontWeight="bold">
                    USD MIN {usdHistory[minUsdIdx].toFixed(1)}
                  </text>
                </g>
              )}

              {/* EUR Піки (Max & Min) */}
              {eurHistory.length > 0 && (
                <g>
                  <circle cx={gx(maxEurIdx)} cy={gy(eurHistory[maxEurIdx])} r="7" fill="none" stroke="#a000ff" strokeWidth="2" />
                  <text x={gx(maxEurIdx)} y={gy(eurHistory[maxEurIdx]) - 10} textAnchor="middle" fill="#a000ff" fontSize="10" fontWeight="bold">
                    EUR MAX {eurHistory[maxEurIdx].toFixed(1)}
                  </text>
                  <circle cx={gx(minEurIdx)} cy={gy(eurHistory[minEurIdx])} r="7" fill="none" stroke="#a000ff" strokeWidth="2" />
                  <text x={gx(minEurIdx)} y={gy(eurHistory[minEurIdx]) + 18} textAnchor="middle" fill="#a000ff" fontSize="10" fontWeight="bold">
                    EUR MIN {eurHistory[minEurIdx].toFixed(1)}
                  </text>
                </g>
              )}
            </svg>
          </div>
        )}
      </div>

      {/* Механіки */}
      <div className="glass-panel" style={{ padding: "2rem" }}>
        <h3 style={{ margin: "0 0 1.5rem" }}>⚙️ Як Dirt реагує на монетарну політику ЦБ</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
          {[
            {
              icon: "🖨️", title: "QE — Друк грошей",
              when: "Дефляція < -0.5%", effect: "ЦБ емітує нові Dirt → курс слабшає → ціни зростають → стимулює економіку",
              status: data.qeActive ? { label: "✅ АКТИВНО", color: "#0070ff" } : { label: "⏸️ Не активно", color: "#888" }
            },
            {
              icon: "📉", title: "QT — Кількісне Посилення",
              when: "Інфляція > 3%", effect: "ЦБ продає резервні черв'яки → Dirt вилучається з обігу → курс зміцнюється",
              status: data.inflationRate > 3 ? { label: "✅ АКТИВНО", color: "#ff4444" } : { label: "⏸️ В очікуванні", color: "#888" }
            },
            {
              icon: "📈", title: "Підвищення Ставки",
              when: "Інфляція > 3%", effect: "Кредити дорожчають → менше позик → менше грошей → Dirt зміцнюється",
              status: data.keyRate > 8 ? { label: "✅ АКТИВНО", color: "#ffb000" } : { label: "⏸️ Нейтральна", color: "#888" }
            },
            {
              icon: "💰", title: "Обов'язкові Резерви (RRR)",
              when: `Норматив: ${data.reserveRatio}%`, effect: "Банки мусять тримати резерви → менше кредитної мультиплікації → контроль грошової маси",
              status: { label: `${data.reserveRatio}% RRR`, color: "#00ffaa" }
            },
            {
              icon: "🔥", title: "Luxury Tax — Податок на Розкіш",
              when: "Баланс > 50,000 Dirt", effect: "Надлишок оподатковується 1.5% → Dirt вилучається у Bailout Fund → знижує грошову масу",
              status: { label: "✅ Автоматично", color: "#00ff88" }
            },
            {
              icon: "📜", title: "Облігації ЦБ (12%)",
              when: "Добровільне заморожування", effect: "Гравці замороджують Dirt на 15 хв → виводяться з обігу → знижує тиск на ціни",
              status: { label: "✅ Доступно", color: "#a000ff" }
            },
          ].map(m => (
            <div key={m.title} style={{ padding: "1.2rem", borderRadius: "12px", background: "rgba(0,0,0,0.03)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                <h4 style={{ margin: 0, fontSize: "0.95rem" }}>{m.icon} {m.title}</h4>
                <span style={{ background: m.status.color + "22", color: m.status.color, border: `1px solid ${m.status.color}55`, padding: "2px 8px", borderRadius: "12px", fontSize: "0.72rem", fontWeight: "bold", whiteSpace: "nowrap" }}>
                  {m.status.label}
                </span>
              </div>
              <p style={{ margin: "0 0 6px", fontSize: "0.78rem", color: "var(--primary)", fontWeight: "bold" }}>Коли: {m.when}</p>
              <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.5" }}>{m.effect}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
