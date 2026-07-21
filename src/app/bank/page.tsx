"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import WormCard from "@/components/WormCard";

interface RatePoint {
  label: string;
  cbRate: number;
  bankRate: number;
}

export default function BankPage() {
  const [data, setData] = useState<{ centralBank: any; banks: any[]; myLoans: any[]; myBonds?: any[]; cbReserveWorms?: any[] } | null>(null);
  const [loanAmount, setLoanAmount] = useState<number>(1000);
  const [bondAmount, setBondAmount] = useState<number>(2000);
  const [selectedBankId, setSelectedBankId] = useState<string>("");
  const [bankMode, setBankMode] = useState<"MINUTELY" | "HOURLY" | "MONTHLY">("MINUTELY");
  const [newBankName, setNewBankName] = useState("");
  const [newBankRate, setNewBankRate] = useState(8.0);
  const [newBankReserve, setNewBankReserve] = useState(10000);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  const fetchBankData = async () => {
    try {
      const res = await fetch("/api/bank");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchBankData();
    const interval = setInterval(fetchBankData, 10000);
    return () => clearInterval(interval);
  }, []);

  const currentCbRate = data?.centralBank?.keyRate ? Number(data.centralBank.keyRate.toFixed(1)) : 5.0;

  const minutelyData: RatePoint[] = [
    { label: "-6 хв", cbRate: 5.0, bankRate: 8.0 },
    { label: "-5 хв", cbRate: 5.2, bankRate: 8.2 },
    { label: "-4 хв", cbRate: 5.5, bankRate: 8.5 },
    { label: "-3 хв", cbRate: 5.3, bankRate: 8.3 },
    { label: "-2 хв", cbRate: 5.8, bankRate: 8.8 },
    { label: "-1 хв", cbRate: 6.0, bankRate: 9.0 },
    { label: "Зараз", cbRate: currentCbRate, bankRate: Number((currentCbRate * 1.5).toFixed(1)) }
  ];

  const chartData = minutelyData;
  const width = 750;
  const height = 280;
  const paddingLeft = 55;
  const paddingRight = 35;
  const paddingTop = 40;
  const paddingBottom = 40;

  const minRate = 0;
  const maxRate = 20;

  const getX = (index: number) => paddingLeft + (index * (width - paddingLeft - paddingRight)) / (chartData.length - 1);
  const getY = (rate: number) => height - paddingBottom - ((rate - minRate) * (height - paddingTop - paddingBottom)) / (maxRate - minRate);

  const cbPoints = chartData.map((d, i) => `${getX(i)},${getY(d.cbRate)}`).join(" ");
  const bankPoints = chartData.map((d, i) => `${getX(i)},${getY(d.bankRate)}`).join(" ");

  const handleTakeLoan = async () => {
    if (!session) return alert("Будь ласка, увійдіть в акаунт!");
    setLoading(true);
    try {
      const res = await fetch("/api/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TAKE",
          amount: loanAmount,
          bankId: selectedBankId || null
        })
      });
      const result = await res.json();
      if (res.ok) {
        alert(result.message);
        fetchBankData();
      } else {
        alert(result.message);
      }
    } catch (e) {
      alert("Помилка");
    } finally {
      setLoading(false);
    }
  };

  const handleBuyBond = async () => {
    if (!session) return alert("Будь ласка, увійдіть у систему!");
    setLoading(true);
    try {
      const res = await fetch("/api/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BUY_BOND",
          amount: bondAmount
        })
      });
      const result = await res.json();
      if (res.ok) {
        alert(result.message);
        fetchBankData();
      } else {
        alert(result.message);
      }
    } catch (e) {
      alert("Помилка придбання облігацій");
    } finally {
      setLoading(false);
    }
  };

  const handleRepayLoan = async (loanId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REPAY",
          loanId
        })
      });
      const result = await res.json();
      if (res.ok) {
        alert(result.message);
        fetchBankData();
      } else {
        alert(result.message);
      }
    } catch (e) {
      alert("Помилка");
    } finally {
      setLoading(false);
    }
  };

  const reserveWormsCount = data?.cbReserveWorms?.length || 0;
  const reserveTotalHash = data?.cbReserveWorms ? data.cbReserveWorms.reduce((acc, w) => acc + w.hashRate, 0) : 0;

  return (
    <div className="container">
      <h2>🏛️ Центральний Банк Землі та Монетарні Інструменти</h2>
      <p style={{ color: "var(--text-muted)" }}>Управління кредитами, Антиінфляційні Облігації ЦБ, Податок на багатство та Черв'ячний Резерв.</p>

      {data ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginTop: "2rem" }}>
          {/* Показники Центрабанку */}
          <div className="grid">
            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", border: "2px solid var(--primary)" }}>
              <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Ключова Облікова Ставка ЦБ</span>
              <h1 style={{ fontSize: "2.8rem", color: "var(--primary)", margin: "0.5rem 0" }}>
                {data.centralBank?.keyRate.toFixed(1)}%
              </h1>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Регулюється під час інфляції</p>
            </div>

            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center" }}>
              <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Фонд Порятунку Банків (Bailout)</span>
              <h1 style={{ fontSize: "2.5rem", color: "var(--secondary)", margin: "0.5rem 0" }}>
                {Math.floor(data.centralBank?.bailoutFund || 0)} Dirt
              </h1>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Поповнюється Податком на Розкіш (1.5%)</p>
            </div>

            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>🌐 ВВП Країни Черв'яків (GDP)</span>
              <h1 style={{ fontSize: "2.5rem", color: "var(--primary)", margin: "0.5rem 0" }}>
                {Math.floor(data.centralBank?.gdp || 500000)} Dirt
              </h1>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Загальний внутрішній продукт</p>
            </div>
          </div>

          {/* 📜 Антиінфляційні Облігації ЦБ */}
          <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--secondary)" }}>
            <h3>📜 Придбати Антиінфляційні Облігації Ґрунту (+12% прибутку)</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "4px" }}>
              Заморожуйте кошти на 15 черв'ячних днів (15 хвилин) для боротьби з гіперінфляцією та гарантовано отримайте +12% прибутку від ЦБ!
            </p>

            <div style={{ display: "flex", gap: "1rem", marginTop: "1rem", maxWidth: "500px" }}>
              <input
                type="number"
                value={bondAmount}
                onChange={(e) => setBondAmount(Number(e.target.value))}
                min={500}
                step={500}
              />
              <button className="btn" onClick={handleBuyBond} disabled={loading} style={{ whiteSpace: "nowrap" }}>
                Придбати Облігації
              </button>
            </div>

            {/* Активні облігації */}
            {data.myBonds && data.myBonds.length > 0 && (
              <div style={{ marginTop: "1.5rem" }}>
                <h4 style={{ color: "var(--primary)" }}>Ваші куплені облігації ({data.myBonds.length}):</h4>
                <div className="grid" style={{ marginTop: "0.8rem" }}>
                  {data.myBonds.map(b => (
                    <div key={b.id} className="glass-panel" style={{ padding: "1rem", fontSize: "0.85rem" }}>
                      <p>Сума: <b>{b.amount} Dirt</b></p>
                      <p>Прибуток (+12%): <b>{Math.round(b.amount * 1.12)} Dirt</b></p>
                      <p style={{ color: "var(--primary)", marginTop: "4px" }}>
                        Виплата: <b>{new Date(b.dueDate).toLocaleTimeString()}</b>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 🏛️ Золото-Черв'ячний Резерв Центрабанку */}
          <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--primary)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, color: "var(--primary)" }}>🏛️ Стратегічний Золото-Черв'ячний Резерв ЦБ</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "4px" }}>
                  Конфісковані за непогашені кредити особини та рідкісні черв'яки, викуплені ЦБ для забезпечення валюти.
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "1.1rem", fontWeight: "bold" }}>Всього у Резерві: {reserveWormsCount} осіб</span>
                <p style={{ fontSize: "0.85rem", color: "var(--primary)", margin: "2px 0 0 0" }}>Загальна потужність: +{Math.round(reserveTotalHash)} Dirt/хв</p>
              </div>
            </div>

            {data.cbReserveWorms && data.cbReserveWorms.length > 0 ? (
              <div className="grid" style={{ marginTop: "1.5rem" }}>
                {data.cbReserveWorms.map(w => (
                  <WormCard key={w.id} worm={w} />
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--text-muted)", marginTop: "1rem" }}>
                У резерві ЦБ поки що немає конфіскованих або викуплених черв'яків.
              </p>
            )}
          </div>

          {/* Графік Облікових Ставок */}
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <h3>📈 Графік Ключової Ставки та Ставок Банків (%)</h3>
            <div style={{ display: "flex", gap: "1.5rem", margin: "1rem 0", fontSize: "0.85rem" }}>
              <span style={{ color: "var(--primary)", fontWeight: "bold" }}>● Ключова Ставка ЦБ</span>
              <span style={{ color: "var(--secondary)", fontWeight: "bold" }}>● Середня Ставка Комерційних Банків</span>
            </div>

            <div style={{ width: "100%", overflowX: "auto" }}>
              <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }}>
                {[0, 5, 10, 15, 20].map((val) => {
                  const yVal = getY(val);
                  return (
                    <g key={val}>
                      <line x1={paddingLeft} y1={yVal} x2={width - paddingRight} y2={yVal} stroke="var(--border)" strokeDasharray="4" />
                      <text x={paddingLeft - 10} y={yVal + 4} textAnchor="end" fill="var(--text-muted)" fontSize="12" fontWeight="bold">
                        {val}%
                      </text>
                    </g>
                  );
                })}

                <polyline fill="none" stroke="var(--primary)" strokeWidth="3" points={cbPoints} />
                <polyline fill="none" stroke="var(--secondary)" strokeWidth="3" strokeDasharray="6" points={bankPoints} />

                {chartData.map((d, i) => {
                  const cx = getX(i);
                  const cyCb = getY(d.cbRate);
                  const cyBank = getY(d.bankRate);

                  return (
                    <g key={i}>
                      <text x={cx} y={cyCb - 10} textAnchor="middle" fill="var(--primary)" fontSize="11" fontWeight="bold">
                        {d.cbRate}%
                      </text>
                      <circle cx={cx} cy={cyCb} r="5" fill="var(--primary)" stroke="#fff" strokeWidth="2" />

                      <text x={cx} y={cyBank - 10} textAnchor="middle" fill="var(--secondary)" fontSize="11" fontWeight="bold">
                        {d.bankRate}%
                      </text>
                      <circle cx={cx} cy={cyBank} r="5" fill="var(--secondary)" stroke="#fff" strokeWidth="2" />

                      <text x={cx} y={height - 10} textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontWeight="bold">
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Кредити */}
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <h3>💳 Взяти Кредит у Землі</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem", maxWidth: "500px" }}>
              <div>
                <label style={{ fontWeight: "bold", display: "block", marginBottom: "0.5rem" }}>Сума Кредиту (Dirt):</label>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  min={100}
                  max={50000}
                />
              </div>

              <div>
                <label style={{ fontWeight: "bold", display: "block", marginBottom: "0.5rem" }}>Оберіть Банк:</label>
                <select
                  style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--border)" }}
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(e.target.value)}
                >
                  <option value="">🏛️ Центральний Банк Землі ({data.centralBank?.keyRate.toFixed(1)}%)</option>
                  {data.banks.map(b => (
                    <option key={b.id} value={b.id} disabled={b.isBankrupt || b.isClosedByCB}>
                      {b.name} ({b.interestRate}%) {b.isBankrupt ? "[БАНКРУТ]" : b.isClosedByCB ? "[ЗАКРИТО ЦБ]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <button className="btn" onClick={handleTakeLoan} disabled={loading}>
                {loading ? "Обробка..." : "Отримати Кредит"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p style={{ marginTop: "2rem" }}>Завантаження даних банку...</p>
      )}
    </div>
  );
}
