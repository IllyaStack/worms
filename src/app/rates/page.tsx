"use client";

import { useEffect, useState } from "react";

interface RatePoint {
  label: string;
  usd: number;
  eur: number;
}

export default function RatesPage() {
  const [data, setData] = useState<{ usdRate: number; eurRate: number; currencyName: string; currencyVersion: number; dirtInUsd: number; dirtInEur: number; updatedAt: string } | null>(null);
  const [chartMode, setChartMode] = useState<"MINUTELY" | "HOURLY" | "MONTHLY">("MINUTELY");

  const currentUsd = data ? Number(data.usdRate.toFixed(1)) : 40.0;
  const currentEur = data ? Number(data.eurRate.toFixed(1)) : 42.5;

  const minutelyHistory: RatePoint[] = [
    { label: "-6 хв", usd: 38.5, eur: 40.2 },
    { label: "-5 хв", usd: 39.1, eur: 41.5 },
    { label: "-4 хв", usd: 40.8, eur: 43.0 },
    { label: "-3 хв", usd: 39.5, eur: 41.8 },
    { label: "-2 хв", usd: 41.2, eur: 43.5 },
    { label: "-1 хв", usd: 40.0, eur: 42.1 },
    { label: "Зараз", usd: currentUsd, eur: currentEur },
  ];

  const hourlyHistory: RatePoint[] = [
    { label: "12:00", usd: 37.2, eur: 39.5 },
    { label: "13:00", usd: 38.5, eur: 40.8 },
    { label: "14:00", usd: 41.0, eur: 43.2 },
    { label: "15:00", usd: 40.2, eur: 42.4 },
    { label: "16:00", usd: 43.1, eur: 45.6 },
    { label: "17:00", usd: 39.8, eur: 42.0 },
    { label: "Поточна", usd: currentUsd, eur: currentEur },
  ];

  const monthlyHistory: RatePoint[] = [
    { label: "Лют", usd: 28.5, eur: 30.2 },
    { label: "Бер", usd: 32.1, eur: 34.0 },
    { label: "Кві", usd: 29.8, eur: 31.5 },
    { label: "Тра", usd: 35.4, eur: 37.8 },
    { label: "Чер", usd: 42.0, eur: 44.5 },
    { label: "Лип", usd: 38.7, eur: 41.0 },
    { label: "Зараз", usd: currentUsd, eur: currentEur },
  ];

  const historyData = chartMode === "MINUTELY" ? minutelyHistory : chartMode === "HOURLY" ? hourlyHistory : monthlyHistory;

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const res = await fetch('/api/rates');
        if (res.ok) {
          setData(await res.json());
        }
      } catch (e) {}
    };

    fetchRates();
    const interval = setInterval(fetchRates, 10000);
    return () => clearInterval(interval);
  }, []);

  const width = 750;
  const height = 280;
  const paddingLeft = 55;
  const paddingRight = 35;
  const paddingTop = 40;
  const paddingBottom = 40;

  const minRate = 20;
  const maxRate = 55;

  const getX = (index: number) => paddingLeft + (index * (width - paddingLeft - paddingRight)) / (historyData.length - 1);
  const getY = (rate: number) => height - paddingBottom - ((rate - minRate) * (height - paddingTop - paddingBottom)) / (maxRate - minRate);

  const usdPoints = historyData.map((d, i) => `${getX(i)},${getY(d.usd)}`).join(" ");
  const eurPoints = historyData.map((d, i) => `${getX(i)},${getY(d.eur)}`).join(" ");

  const yTicks = [20, 30, 40, 50];

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2>Курс {data?.currencyName || "Dirt"} (USD / EUR) та Аналітика</h2>
          <p style={{ color: 'var(--text-muted)' }}>Валюта: <b>{data?.currencyName}</b> (Версія {data?.currencyVersion})</p>
        </div>
      </div>

      {data ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: '2rem' }}>
          {/* Картки USD та EUR */}
          <div className="grid">
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>🇺🇸 Курс Долара (USD до {data.currencyName})</span>
              <h1 style={{ fontSize: '2.5rem', color: 'var(--primary)', margin: '0.5rem 0' }}>
                1 USD = {data.usdRate.toFixed(2)} {data.currencyName}
              </h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(${data.dirtInUsd.toFixed(4)} / {data.currencyName})</p>
            </div>

            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', border: '2px solid var(--secondary)' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>🇪🇺 Курс Євро (EUR до {data.currencyName})</span>
              <h1 style={{ fontSize: '2.5rem', color: 'var(--secondary)', margin: '0.5rem 0' }}>
                1 EUR = {data.eurRate.toFixed(2)} {data.currencyName}
              </h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(&euro;{data.dirtInEur.toFixed(4)} / {data.currencyName})</p>
            </div>
          </div>

          {/* Графік похвилинно з обома валютами */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3>📈 Похвилинний та Погодинний Графік Курсів</h3>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>● 🇺🇸 USD (Долар)</span>
                  <span style={{ color: 'var(--secondary)', fontWeight: 'bold' }}>● 🇪🇺 EUR (Євро)</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className={`btn ${chartMode === "MINUTELY" ? "" : "btn-secondary"}`}
                  onClick={() => setChartMode("MINUTELY")}
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                >
                  ⏱️ Похвилинно
                </button>
                <button
                  className={`btn ${chartMode === "HOURLY" ? "" : "btn-secondary"}`}
                  onClick={() => setChartMode("HOURLY")}
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                >
                  ⏳ Погодинно
                </button>
                <button
                  className={`btn ${chartMode === "MONTHLY" ? "" : "btn-secondary"}`}
                  onClick={() => setChartMode("MONTHLY")}
                  style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                >
                  📅 За Місяцями
                </button>
              </div>
            </div>

            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
                {yTicks.map((val) => {
                  const yVal = getY(val);
                  return (
                    <g key={val}>
                      <line
                        x1={paddingLeft}
                        y1={yVal}
                        x2={width - paddingRight}
                        y2={yVal}
                        stroke="var(--border)"
                        strokeDasharray="4"
                      />
                      <text
                        x={paddingLeft - 10}
                        y={yVal + 4}
                        textAnchor="end"
                        fill="var(--text-muted)"
                        fontSize="12"
                        fontWeight="bold"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Лінія USD */}
                <polyline fill="none" stroke="var(--primary)" strokeWidth="3" points={usdPoints} />

                {/* Лінія EUR */}
                <polyline fill="none" stroke="var(--secondary)" strokeWidth="3" strokeDasharray="6" points={eurPoints} />

                {/* Точки та підписи */}
                {historyData.map((d, i) => {
                  const cx = getX(i);
                  const cyUsd = getY(d.usd);
                  const cyEur = getY(d.eur);

                  return (
                    <g key={i}>
                      {/* USD значення */}
                      <text x={cx} y={cyUsd - 10} textAnchor="middle" fill="var(--primary)" fontSize="11" fontWeight="bold">
                        {d.usd}
                      </text>
                      <circle cx={cx} cy={cyUsd} r="5" fill="var(--primary)" stroke="#fff" strokeWidth="2" />

                      {/* EUR значення */}
                      <text x={cx} y={cyEur - 10} textAnchor="middle" fill="var(--secondary)" fontSize="11" fontWeight="bold">
                        {d.eur}
                      </text>
                      <circle cx={cx} cy={cyEur} r="5" fill="var(--secondary)" stroke="#fff" strokeWidth="2" />

                      {/* Підпис часу */}
                      <text x={cx} y={height - 12} textAnchor="middle" fill="var(--text-muted)" fontSize="12" fontWeight="bold">
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      ) : (
        <p style={{ marginTop: '2rem' }}>Завантаження даних курсу...</p>
      )}
    </div>
  );
}
