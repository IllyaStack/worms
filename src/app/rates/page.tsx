"use client";

import { useEffect, useState, useRef } from "react";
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
}

interface HistoryPoint { t: number; usd: number; eur: number; inflation: number; }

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
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const historyRef = useRef<HistoryPoint[]>([]);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch("/api/rates");
        if (res.ok) {
          const d: RateData = await res.json();
          setData(d);
          setLoading(false);
          const pt: HistoryPoint = { t: Date.now(), usd: d.usdRate, eur: d.eurRate, inflation: d.inflationRate };
          historyRef.current = [...historyRef.current.slice(-29), pt];
          setHistory([...historyRef.current]);
        }
      } catch {}
    };
    fetch_();
    const iv = setInterval(fetch_, 8000);
    return () => clearInterval(iv);
  }, []);

  if (loading || !data) return (
    <div className="container">
      <WormLoader text="Завантаження монетарних даних..." />
    </div>
  );

  const usdHistory = history.map(h => h.usd);
  const eurHistory = history.map(h => h.eur);
  const inflHistory = history.map(h => h.inflation);

  const inflColor = data.inflationRate > 3 ? "#ff4444" : data.inflationRate < -1 ? "#00ff88" : "#ffb000";
  const inflIcon = data.inflationRate > 0.5 ? "📈" : data.inflationRate < -0.5 ? "📉" : "➡️";

  // Threat level
  let threatLevel = { label: "🟢 НОРМА", color: "#00ff88", desc: "Інфляція в прийнятних межах. Ринок стабільний." };
  if (data.qeActive) threatLevel = { label: "🔵 QE АКТИВНЕ", color: "#0070ff", desc: "ЦБ друкує гроші для боротьби з дефляцією. Dirt може подешевшати." };
  if (data.inflationRate > 3) threatLevel = { label: "🟡 ПОМІРНА ІНФЛЯЦІЯ", color: "#ffb000", desc: "Інфляція вище норми. ЦБ підвищує ставки." };
  if (data.inflationRate > 7) threatLevel = { label: "🟠 ВИСОКА ІНФЛЯЦІЯ", color: "#ff6600", desc: "Чорв'яки дорожчають! Вкладайте в облігації." };
  if (data.inflationRate > 15) threatLevel = { label: "🔴 ГІПЕРІНФЛЯЦІЯ!", color: "#ff3333", desc: "Критичний рівень. Загроза деномінації валюти!" };

  // SVG chart (30 points)
  const W = 800, H = 220, PL = 55, PR = 30, PT = 30, PB = 35;
  const pts30 = history.slice(-30);
  const allRates = [...pts30.map(p => p.usd), ...pts30.map(p => p.eur)];
  const minR = Math.max(15, Math.min(...allRates) - 2);
  const maxR = Math.min(200, Math.max(...allRates) + 2);
  const gx = (i: number) => PL + (i / Math.max(pts30.length - 1, 1)) * (W - PL - PR);
  const gy = (v: number) => H - PB - ((v - minR) / (maxR - minR)) * (H - PT - PB);
  const usdPts = pts30.map((p, i) => `${gx(i)},${gy(p.usd)}`).join(" ");
  const eurPts = pts30.map((p, i) => `${gx(i)},${gy(p.eur)}`).join(" ");

  return (
    <div className="container">
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ margin: 0, color: "var(--primary)" }}>📊 Монетарна Панель — {data.currencyName}</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px" }}>
          Версія валюти: <b>v{data.currencyVersion}</b> &nbsp;|&nbsp;
          Оновлено: {new Date(data.updatedAt).toLocaleTimeString()}
        </p>
      </div>

      {/* Threat banner */}
      <div className="glass-panel" style={{
        padding: "1rem 1.5rem", marginBottom: "2rem",
        border: `2px solid ${threatLevel.color}`,
        display: "flex", alignItems: "center", gap: "1rem",
        background: threatLevel.color + "11"
      }}>
        <span style={{ fontSize: "1.8rem" }}>{threatLevel.label.split(" ")[0]}</span>
        <div>
          <b style={{ color: threatLevel.color, fontSize: "1.05rem" }}>{threatLevel.label.slice(3)}</b>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>{threatLevel.desc}</p>
        </div>
        {data.qeActive && (
          <div style={{ marginLeft: "auto", background: "#0070ff22", border: "1px solid #0070ff", padding: "6px 14px", borderRadius: "8px", color: "#0070ff", fontWeight: "bold", fontSize: "0.85rem" }}>
            🖨️ QE: ЦБ друкує гроші
          </div>
        )}
      </div>

      {/* Main KPI grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>

        {/* USD */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: "4px solid var(--primary)" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🇺🇸 USD</p>
          <h2 style={{ margin: "0 0 4px", color: "var(--primary)", fontSize: "1.8rem" }}>
            {data.usdRate.toFixed(2)} <span style={{ fontSize: "0.9rem" }}>{data.currencyName}</span>
          </h2>
          <TrendBadge value={data.trendPct} />
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={usdHistory} color="var(--primary)" />
          </div>
        </div>

        {/* EUR */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: "4px solid var(--secondary)" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🇪🇺 EUR</p>
          <h2 style={{ margin: "0 0 4px", color: "var(--secondary)", fontSize: "1.8rem" }}>
            {data.eurRate.toFixed(2)} <span style={{ fontSize: "0.9rem" }}>{data.currencyName}</span>
          </h2>
          <TrendBadge value={(data.eurRate - data.prevUsdRate * 1.06) / (data.prevUsdRate * 0.01)} />
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={eurHistory} color="var(--secondary)" />
          </div>
        </div>

        {/* Inflation */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: `4px solid ${inflColor}` }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>{inflIcon} Інфляція</p>
          <h2 style={{ margin: "0 0 4px", color: inflColor, fontSize: "1.8rem" }}>
            {data.inflationRate >= 0 ? "+" : ""}{data.inflationRate.toFixed(2)}%
          </h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Згладжена (EMA)</span>
          <div style={{ marginTop: "8px" }}>
            <MiniSparkline data={inflHistory} color={inflColor} />
          </div>
        </div>

        {/* Key rate */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: "4px solid #ffb000" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🏛️ Ставка ЦБ</p>
          <h2 style={{ margin: "0 0 4px", color: "#ffb000", fontSize: "1.8rem" }}>{data.keyRate.toFixed(2)}%</h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            {data.keyRate > 10 ? "Жорстка монетарна політика" : data.keyRate < 3 ? "М'яка / стимулювальна" : "Нейтральна"}
          </span>
        </div>

        {/* Money supply */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: "4px solid #00ffaa" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>💰 Грошова маса</p>
          <h2 style={{ margin: "0 0 4px", color: "#00ffaa", fontSize: "1.4rem" }}>
            {Math.round(data.moneySupply).toLocaleString()} <span style={{ fontSize: "0.8rem" }}>{data.currencyName}</span>
          </h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>M2: гроші в обігу</span>
        </div>

        {/* Total printed */}
        <div className="glass-panel" style={{ padding: "1.5rem", borderLeft: `4px solid ${data.totalPrinted > 0 ? "#ff6600" : "#555"}` }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "uppercase" }}>🖨️ QE (Надруковано)</p>
          <h2 style={{ margin: "0 0 4px", color: data.totalPrinted > 0 ? "#ff6600" : "#888", fontSize: "1.4rem" }}>
            {Math.round(data.totalPrinted).toLocaleString()} <span style={{ fontSize: "0.8rem" }}>{data.currencyName}</span>
          </h2>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            {data.totalPrinted > 0 ? "⚠️ ЦБ емітував нові кошти" : "✅ Емісія не проводилась"}
          </span>
        </div>
      </div>

      {/* Live chart */}
      <div className="glass-panel" style={{ padding: "2rem", marginBottom: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <h3 style={{ margin: 0 }}>📈 Графік Курсів (останні {pts30.length} тіків)</h3>
            <div style={{ display: "flex", gap: "1.5rem", marginTop: "6px", fontSize: "0.85rem" }}>
              <span style={{ color: "var(--primary)", fontWeight: "bold" }}>● USD</span>
              <span style={{ color: "var(--secondary)", fontWeight: "bold" }}>● EUR</span>
            </div>
          </div>
          <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Тренд: <TrendBadge value={data.trendPct} suffix="% vs попередній тік" />
          </div>
        </div>

        {pts30.length < 2 ? (
          <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>
            Збираємо дані для графіку... (потрібно 2+ тіки)
          </p>
        ) : (
          <div style={{ width: "100%", overflowX: "auto" }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
              {[minR, (minR + maxR) / 2, maxR].map(v => (
                <g key={v}>
                  <line x1={PL} y1={gy(v)} x2={W - PR} y2={gy(v)} stroke="var(--border)" strokeDasharray="4" />
                  <text x={PL - 6} y={gy(v) + 4} textAnchor="end" fill="var(--text-muted)" fontSize="11">{v.toFixed(1)}</text>
                </g>
              ))}
              <polyline fill="none" stroke="var(--primary)" strokeWidth="2.5" points={usdPts} />
              <polyline fill="none" stroke="var(--secondary)" strokeWidth="2.5" strokeDasharray="5" points={eurPts} />
              {pts30.map((p, i) => (
                <g key={i}>
                  <circle cx={gx(i)} cy={gy(p.usd)} r="3" fill="var(--primary)" />
                  <circle cx={gx(i)} cy={gy(p.eur)} r="3" fill="var(--secondary)" />
                </g>
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* Monetary mechanics explanation */}
      <div className="glass-panel" style={{ padding: "2rem" }}>
        <h3 style={{ margin: "0 0 1.5rem" }}>⚙️ Як Dirt реагує на монетарну політику ЦБ</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1rem" }}>
          {[
            {
              icon: "🖨️", title: "QE — Друк грошей",
              when: "Дефляція < -1%", effect: "ЦБ емітує нові Dirt → курс слабшає → ціни зростають → стимулює економіку",
              status: data.qeActive ? { label: "✅ АКТИВНО", color: "#0070ff" } : { label: "⏸️ Не активно", color: "#888" }
            },
            {
              icon: "📉", title: "QT — Кількісне Посилення",
              when: "Інфляція > 5%", effect: "ЦБ продає резервні черв'яки → Dirt вилучається з обігу → курс зміцнюється",
              status: data.inflationRate > 5 ? { label: "✅ АКТИВНО", color: "#ff4444" } : { label: "⏸️ В очікуванні", color: "#888" }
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
