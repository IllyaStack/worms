"use client";

import { useEffect, useState } from "react";
import WormLoader from "@/components/WormLoader";

export default function BankManagementPage() {
  const [banks, setBanks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBankId, setActiveBankId] = useState<string | null>(null);

  // Форма оновлення ставок
  const [interestRate, setInterestRate] = useState(8.0);
  const [depositRate, setDepositRate] = useState(3.0);

  const fetchBanks = async () => {
    try {
      const res = await fetch("/api/bank/my");
      if (res.ok) {
        const data = await res.json();
        setBanks(data);
        if (data.length > 0 && !activeBankId) {
          setActiveBankId(data[0].id);
          setInterestRate(data[0].interestRate);
          setDepositRate(data[0].depositRate);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanks();
  }, []);

  const handleUpdateRates = async () => {
    if (!activeBankId) return;
    try {
      const res = await fetch("/api/bank/my", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_RATES", bankId: activeBankId, interestRate, depositRate })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchBanks();
      } else {
        alert(data.message);
      }
    } catch (e) {
      alert("Помилка оновлення ставок");
    }
  };

  if (loading) return <WormLoader text="Завантаження банківської системи..." />;

  if (banks.length === 0) {
    return (
      <div className="container" style={{ textAlign: "center", marginTop: "10vh" }}>
        <h2>🏦 У вас немає власного банку</h2>
        <p>Створіть свій банк у Центральному Банку, щоб керувати ним.</p>
        <a href="/bank" className="btn" style={{ background: "#2563eb", color: "#fff", textDecoration: "none" }}>Перейти до ЦБ</a>
      </div>
    );
  }

  const activeBank = banks.find(b => b.id === activeBankId) || banks[0];

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h2 style={{ margin: 0 }}>🏦 Керування Банком</h2>
        <select className="input" value={activeBankId || ""} onChange={e => {
          const bank = banks.find(b => b.id === e.target.value);
          if (bank) {
            setActiveBankId(bank.id);
            setInterestRate(bank.interestRate);
            setDepositRate(bank.depositRate);
          }
        }} style={{ width: "250px" }}>
          {banks.map(b => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      {activeBank.isBankrupt && (
        <div style={{ background: "#fef2f2", color: "#991b1b", padding: "1rem", borderRadius: "12px", border: "1px solid #f87171", marginBottom: "2rem" }}>
          <b>⚠️ БАНКРУТСТВО:</b> Ваш банк збанкрутував! Усі операції призупинено.
        </div>
      )}

      {activeBank.isClosedByCB && (
        <div style={{ background: "#fef2f2", color: "#991b1b", padding: "1rem", borderRadius: "12px", border: "1px solid #f87171", marginBottom: "2rem" }}>
          <b>🛑 ЗАКРИТО ЦЕНТРАЛЬНИМ БАНКОМ:</b> Ваш банк порушив нормативи і був закритий регулятором.
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2rem" }}>
        
        {/* СТАТИСТИКА БАНКУ */}
        <div className="glass-panel" style={{ padding: "1.5rem" }}>
          <h3 style={{ margin: "0 0 1rem", borderBottom: "1px solid rgba(0,0,0,0.1)", paddingBottom: "0.5rem" }}>📊 Резерви та Активи</h3>
          
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.8rem", fontSize: "1.1rem" }}>
            <span>Капітал (Резерв):</span>
            <span style={{ fontWeight: "bold", color: "#16a34a" }}>{Math.round(activeBank.reserve).toLocaleString()} Dirt</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.8rem" }}>
            <span>Видано кредитів гравцям:</span>
            <span style={{ fontWeight: "bold" }}>{activeBank.loans.length}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.8rem" }}>
            <span>Видано кредитів черв'якам:</span>
            <span style={{ fontWeight: "bold" }}>{activeBank.wormLoans.length}</span>
          </div>
        </div>

        {/* НАЛАШТУВАННЯ СТАВОК */}
        <div className="glass-panel" style={{ padding: "1.5rem" }}>
          <h3 style={{ margin: "0 0 1rem", borderBottom: "1px solid rgba(0,0,0,0.1)", paddingBottom: "0.5rem" }}>⚙️ Монетарна Політика</h3>
          
          <div style={{ marginBottom: "1.2rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>
              Кредитна ставка (Interest Rate): {interestRate}%
            </label>
            <input 
              type="range" 
              min="1" max="100" step="0.5" 
              value={interestRate} 
              onChange={e => setInterestRate(Number(e.target.value))} 
              style={{ width: "100%" }}
              disabled={activeBank.isBankrupt || activeBank.isClosedByCB}
            />
            <small style={{ color: "#64748b" }}>Відсоток, під який ви видаєте гроші позичальникам.</small>
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "bold" }}>
              Депозитна ставка (Deposit Rate): {depositRate}%
            </label>
            <input 
              type="range" 
              min="0.1" max="50" step="0.1" 
              value={depositRate} 
              onChange={e => setDepositRate(Number(e.target.value))} 
              style={{ width: "100%" }}
              disabled={activeBank.isBankrupt || activeBank.isClosedByCB}
            />
            <small style={{ color: "#64748b" }}>Відсоток, який ви виплачуєте вкладникам (в майбутньому).</small>
          </div>

          <button 
            className="btn" 
            onClick={handleUpdateRates}
            disabled={activeBank.isBankrupt || activeBank.isClosedByCB}
            style={{ width: "100%", background: "#2563eb", color: "#fff" }}
          >
            💾 Зберегти Політику
          </button>
        </div>

      </div>

    </div>
  );
}
