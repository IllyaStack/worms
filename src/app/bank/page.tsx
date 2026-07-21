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
  const [data, setData] = useState<{ centralBank: any; banks: any[]; myLoans: any[]; cbReserveWorms?: any[] } | null>(null);
  const [loanAmount, setLoanAmount] = useState<number>(1000);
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

  const hourlyData: RatePoint[] = [
    { label: "-6 год", cbRate: 4.5, bankRate: 7.5 },
    { label: "-5 год", cbRate: 4.8, bankRate: 7.8 },
    { label: "-4 год", cbRate: 5.0, bankRate: 8.0 },
    { label: "-3 год", cbRate: 5.5, bankRate: 8.5 },
    { label: "-2 год", cbRate: 6.0, bankRate: 9.0 },
    { label: "-1 год", cbRate: 5.7, bankRate: 8.7 },
    { label: "Поточна", cbRate: currentCbRate, bankRate: Number((currentCbRate * 1.5).toFixed(1)) }
  ];

  const monthlyData: RatePoint[] = [
    { label: "Лют", cbRate: 4.0, bankRate: 7.0 },
    { label: "Бер", cbRate: 4.5, bankRate: 7.5 },
    { label: "Кві", cbRate: 4.2, bankRate: 7.2 },
    { label: "Тра", cbRate: 5.0, bankRate: 8.0 },
    { label: "Чер", cbRate: 6.5, bankRate: 9.5 },
    { label: "Лип", cbRate: 5.8, bankRate: 8.8 },
    { label: "Зараз", cbRate: currentCbRate, bankRate: Number((currentCbRate * 1.5).toFixed(1)) }
  ];

  const chartData = bankMode === "MINUTELY" ? minutelyData : bankMode === "HOURLY" ? hourlyData : monthlyData;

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

  const handleCreateBank = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setLoading(true);
    try {
      const res = await fetch("/api/bank/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBankName,
          interestRate: newBankRate,
          initialReserve: newBankReserve
        })
      });
      const result = await res.json();
      if (res.ok) {
        alert("Комерційний банк успішно засновано під контролем ЦБ!");
        setNewBankName("");
        fetchBankData();
      } else {
        alert("Помилка: " + result.message);
      }
    } catch (e) {
      alert("Помилка створення банку");
    } finally {
      setLoading(false);
    }
  };

  const reserveWormsCount = data?.cbReserveWorms?.length || 0;
  const reserveTotalHash = data?.cbReserveWorms ? data.cbReserveWorms.reduce((acc, w) => acc + w.hashRate, 0) : 0;

  return (
    <div className="container">
      <h2>🏛️ Центральний Банк Землі та Банківська Система</h2>
      <p style={{ color: "var(--text-muted)" }}>Управління кредитами, моніторинг облікових ставок, створення банків та Черв'ячний Резерв ЦБ.</p>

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
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Для рефінансування банкрутів</p>
            </div>

            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", border: "1px solid var(--border)" }}>
              <span style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>🌐 ВВП Країни Черв'яків (GDP)</span>
              <h1 style={{ fontSize: "2.5rem", color: "var(--primary)", margin: "0.5rem 0" }}>
                {Math.floor(data.centralBank?.gdp || 500000)} Dirt
              </h1>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Загальний внутрішній продукт</p>
            </div>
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3>📈 Графік Ключової Ставки та Ставок Банків (%)</h3>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  className={`btn ${bankMode === "MINUTELY" ? "" : "btn-secondary"}`}
                  onClick={() => setBankMode("MINUTELY")}
                  style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                >
                  ⏱️ Похвилинно
                </button>
                <button
                  className={`btn ${bankMode === "HOURLY" ? "" : "btn-secondary"}`}
                  onClick={() => setBankMode("HOURLY")}
                  style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                >
                  ⏳ Погодинно
                </button>
                <button
                  className={`btn ${bankMode === "MONTHLY" ? "" : "btn-secondary"}`}
                  onClick={() => setBankMode("MONTHLY")}
                  style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                >
                  📅 Місячно
                </button>
              </div>
            </div>

            <div style={{ display: "flex", gap: "1.5rem", marginBottom: "1rem", fontSize: "0.85rem" }}>
              <span style={{ color: "var(--primary)", fontWeight: "bold" }}>● Ключова Ставка ЦБ</span>
              <span style={{ color: "var(--secondary)", fontWeight: "bold" }}>● Середня Ставка Комерційних Банків</span>
            </div>

            <div style={{ width: "100%", overflowX: "auto" }}>
              <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }}>
                {[0, 5, 10, 15, 20].map((val) => {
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

          {/* Форма взяття кредиту */}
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

          {/* Форма Заснування Приватного Банку */}
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <h3>🏦 Заснувати Приватний Комерційний Банк</h3>
            <p style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>
              Вартість франшизи ліцензії ЦБ: <b>50,000 Dirt</b>. Ви контролюєте процентну ставку та резерв банку.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "500px" }}>
              <input
                type="text"
                placeholder="Назва Банку (напр. 'Черв'якФінанс')"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
              />

              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.85rem", fontWeight: "bold" }}>Процентна Ставка (%):</label>
                  <input
                    type="number"
                    value={newBankRate}
                    onChange={(e) => setNewBankRate(Number(e.target.value))}
                    step="0.5"
                    min="1"
                    max="35"
                  />
                </div>

                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.85rem", fontWeight: "bold" }}>Стартовий Резерв (Dirt):</label>
                  <input
                    type="number"
                    value={newBankReserve}
                    onChange={(e) => setNewBankReserve(Number(e.target.value))}
                    step="1000"
                    min="5000"
                  />
                </div>
              </div>

              <button className="btn" onClick={handleCreateBank} disabled={loading}>
                Заснувати Банк (50,000 Dirt + Резерв)
              </button>
            </div>
          </div>

          {/* Активні кредити */}
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <h3>📜 Мої Активні Кредити</h3>
            <p style={{ fontSize: "0.85rem", color: "var(--rarity-boss)", marginTop: "0.4rem" }}>
              ⚠️ Увага: Кредити мають термін погашення (5 хвилин). У разі невиплати виконавча служба конфіскує вашого черв'яка у Резерв ЦБ!
            </p>
            {data.myLoans.length === 0 ? (
              <p style={{ color: "var(--text-muted)", marginTop: "1rem" }}>У вас немає активних кредитів.</p>
            ) : (
              <div className="grid" style={{ marginTop: "1rem" }}>
                {data.myLoans.map(loan => {
                  const repayTotal = Math.round(loan.amount * (1 + loan.interestRate / 100));
                  const isOverdue = new Date(loan.dueDate) < new Date();
                  return (
                    <div key={loan.id} className="glass-panel" style={{ padding: "1.2rem", border: isOverdue ? "2px solid var(--rarity-boss)" : undefined }}>
                      <p><b>Кредитор:</b> {loan.bank ? loan.bank.name : "Центральний Банк"}</p>
                      <p>Сума: <b>{loan.amount} Dirt</b></p>
                      <p>Ставка: <b>{loan.interestRate}%</b></p>
                      <p style={{ color: "var(--primary)", fontWeight: "bold" }}>До сплати: {repayTotal} Dirt</p>
                      <p style={{ fontSize: "0.8rem", color: isOverdue ? "var(--rarity-boss)" : "var(--text-muted)" }}>
                        Термін: <b>{new Date(loan.dueDate).toLocaleTimeString()}</b> {isOverdue ? "(ПРОСТРОЧЕНО!)" : ""}
                      </p>
                      <button
                        className="btn"
                        onClick={() => handleRepayLoan(loan.id)}
                        disabled={loading}
                        style={{ marginTop: "1rem", width: "100%" }}
                      >
                        Погасити Кредит
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Комерційні Банки */}
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <h3>🏦 Комерційні Банки системи</h3>
            <div className="grid" style={{ marginTop: "1rem" }}>
              {data.banks.map(bank => (
                <div
                  key={bank.id}
                  className="glass-panel"
                  style={{
                    padding: "1.5rem",
                    border: bank.isBankrupt || bank.isClosedByCB ? "2px solid var(--rarity-boss)" : "1px solid var(--border)"
                  }}
                >
                  <h4 style={{ margin: 0, color: bank.isBankrupt || bank.isClosedByCB ? "var(--rarity-boss)" : "var(--primary)" }}>
                    {bank.name} {bank.isBankrupt ? "💥 (БАНКРУТ)" : bank.isClosedByCB ? "⚖️ (ЗАКРИТО ЦБ)" : ""}
                  </h4>
                  <p style={{ marginTop: "0.5rem" }}>Резерв: <b>{Math.floor(bank.reserve)} Dirt</b></p>
                  <p>Процентна ставка: <b>{bank.interestRate}%</b></p>
                  {bank.owner && <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Власник: 👤 {bank.owner.username}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p style={{ marginTop: "2rem" }}>Завантаження даних банку...</p>
      )}
    </div>
  );
}
