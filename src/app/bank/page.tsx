"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import WormCard from "@/components/WormCard";
import WormLoader from "@/components/WormLoader";
import Link from "next/link";

const TABS = ["overview", "bonds", "banks", "loans", "economy", "reserve"] as const;
type Tab = typeof TABS[number];

const TAB_LABELS: Record<Tab, string> = {
  overview: "🏛️ Огляд ЦБ",
  bonds: "📜 Облігації",
  banks: "🏦 Банки",
  loans: "💳 Кредити",
  economy: "📊 Економіка",
  reserve: "🐛 Резерв ЦБ",
};

export default function BankPage() {
  const [data, setData] = useState<any | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);

  // Форми
  const [loanAmount, setLoanAmount] = useState(1000);
  const [bondAmount, setBondAmount] = useState(2000);
  const [selectedBankId, setSelectedBankId] = useState("");
  const [newBankName, setNewBankName] = useState("");
  const [newBankRate, setNewBankRate] = useState(8.0);
  const [newBankReserve, setNewBankReserve] = useState(10000);
  const [submitting, setSubmitting] = useState(false);

  const { data: session } = useSession();

  const fetchBankData = async () => {
    try {
      const res = await fetch("/api/bank");
      if (res.ok) setData(await res.json());
    } catch (e) {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchBankData();
    const iv = setInterval(fetchBankData, 8000);
    return () => clearInterval(iv);
  }, []);

  const post = async (body: object) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const d = await res.json();
      if (res.ok) { alert(d.message); fetchBankData(); }
      else alert("❌ " + d.message);
    } catch { alert("Помилка з'єднання"); }
    finally { setSubmitting(false); }
  };

  const createBank = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/bank/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBankName, interestRate: newBankRate, initialReserve: newBankReserve })
      });
      const d = await res.json();
      if (res.ok) { alert("✅ Банк засновано!"); setNewBankName(""); fetchBankData(); }
      else alert("❌ " + d.message);
    } catch { alert("Помилка з'єднання"); }
    finally { setSubmitting(false); }
  };

  const cb = data?.centralBank;
  const cbState = data?.cbState;
  const stateBudget = data?.stateBudget;
  const banks: any[] = data?.banks || [];
  const myLoans: any[] = data?.myLoans || [];
  const myBonds: any[] = data?.myBonds || [];
  const cbReserveWorms: any[] = data?.cbReserveWorms || [];

  const cbRate = (cbState?.keyRate || cb?.keyRate || 7.5).toFixed(1);
  const treasury = Math.floor(stateBudget?.treasury ?? 100000).toLocaleString();
  const defenseFund = Math.floor(stateBudget?.defenseFund ?? 25000).toLocaleString();
  const miningFund = Math.floor(stateBudget?.miningFund ?? 25000).toLocaleString();
  const socialFund = Math.floor(stateBudget?.socialFund ?? 25000).toLocaleString();
  const usdReserves = Math.floor(cbState?.usdReserves ?? 0).toLocaleString();
  const eurReserves = Math.floor(cbState?.eurReserves ?? 0).toLocaleString();
  const dirtReserves = Math.floor(cbState?.dirtReserves ?? 100000).toLocaleString();
  const gdp = Math.floor(data?.moneySupply?.m2 ?? 250000).toLocaleString();
  const bailoutFund = Math.floor(cb?.bailoutFund ?? 100000).toLocaleString();

  const reserveHash = cbReserveWorms.reduce((a: number, w: any) => a + w.hashRate, 0);
  const activeBanks = banks.filter(b => !b.isBankrupt && !b.isClosedByCB);
  const bankruptBanks = banks.filter(b => b.isBankrupt || b.isClosedByCB);

  const state = data?.systemState;
  const inflation = state?.inflationRate ?? 0;
  const qeActive = cb?.qeActive ?? false;
  const reserveCount = cbReserveWorms.length;

  let cbPriority = {
    title: "🟢 Стійкий Нейтральний Режим (Price Stability)",
    badge: "ЦІНОВА СТАБІЛЬНІСТЬ",
    color: "#00ff88",
    bg: "rgba(0, 255, 136, 0.08)",
    border: "rgba(0, 255, 136, 0.4)",
    objective: "Головна задача: Забезпечення цінової стабільності Dirt та нагляд за нормативом RRR (25%) банків.",
    actions: `ЦБ утримує нейтральну облікову ставку (${cbRate}%), виплачує відсотки по облігаціях (+12%) та планово підтримує резерви.`
  };

  if (qeActive || inflation < -1.0) {
    cbPriority = {
      title: "🔵 Кількісне Пом'якшення (QE / Стимулювання Ринку)",
      badge: "ЕМІСІЯ ТА СТИМУЛЮВАННЯ",
      color: "#0070ff",
      bg: "rgba(0, 112, 255, 0.08)",
      border: "rgba(0, 112, 255, 0.4)",
      objective: "Головна задача: Подолання дефляційної спіралі та вливання ліквідності в економіку.",
      actions: `ЦБ знизив ключову ставку до ${cbRate}%, активував емісію Dirt та надає стимулювальні субсидії гравцям.`
    };
  } else if (inflation > 5.0) {
    cbPriority = {
      title: "🔴 Боротьба з Гіперінфляцією (QT / Знеструмлення Ринку)",
      badge: "КРИЗОВИЙ АНТИІНФЛЯЦІЙНИЙ СТАН",
      color: "#ff3333",
      bg: "rgba(255, 51, 51, 0.08)",
      border: "rgba(255, 51, 51, 0.4)",
      objective: "Головна задача: Негайне вилучення надлишкових Dirt з обігу для порятунку купівельної спроможності.",
      actions: `ЦБ підняв облікову ставку до ${cbRate}%, призупинив викуп майна та проводитиме QT — продаж черв'яків зі Резерву для спалення Dirt.`
    };
  } else if (inflation > 3.0) {
    cbPriority = {
      title: "🟡 Помірне Стримування Інфляції (Tightening)",
      badge: "ПОСИЛЕННЯ МОНЕТАРНОЇ ПОЛІТИКИ",
      color: "#ffb000",
      bg: "rgba(255, 176, 0, 0.08)",
      border: "rgba(255, 176, 0, 0.4)",
      objective: "Головна задача: Запобігання розгону інфляції та зв'язування вільної ліквідності у державні облігації.",
      actions: `ЦБ підвищив ключову ставку до ${cbRate}% та закликає гравців купувати Антиінфляційні Облігації (+12% за 15 хв).`
    };
  } else {
    cbPriority = {
      title: "🟢 Стабільний Розвиток та Підтримка Ліквідності",
      badge: "ОПТИМАЛЬНИЙ МОНЕТАРНИЙ СТАН",
      color: "#00ffaa",
      bg: "rgba(0, 255, 170, 0.08)",
      border: "rgba(0, 255, 170, 0.4)",
      objective: `Головна задача: Забезпечення стійкості комерційних банків та кредитної системи.`,
      actions: `ЦБ регулює облікову ставку та підтримує норматив ліквідності приватних банків.`
    };
  }

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1000px", margin: "0 auto", padding: "1rem" }}>
      {/* 🎯 Верхній Активний Баннер Пріоритету та Задачі ЦБ */}
      {!loading && (
        <div className="glass-panel" style={{
          padding: "1.2rem 1.5rem",
          marginBottom: "1.5rem",
          background: cbPriority.bg,
          border: `2px solid ${cbPriority.border}`,
          borderRadius: "16px"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.8rem", marginBottom: "0.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: "bold", background: cbPriority.color, color: "#000", padding: "3px 10px", borderRadius: "12px", textTransform: "uppercase" }}>
                {cbPriority.badge}
              </span>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>● Поточний статус ЦБ</span>
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Інфляція: <b>{inflation >= 0 ? "+" : ""}{inflation.toFixed(2)}%</b> | Ставка: <b>{cbRate}%</b>
            </span>
          </div>

          <h3 style={{ margin: "0 0 0.4rem", color: cbPriority.color, fontSize: "1.2rem" }}>
            {cbPriority.title}
          </h3>
          <p style={{ margin: "0 0 4px", fontSize: "0.95rem", fontWeight: "bold", color: "var(--text-main)" }}>
            🎯 {cbPriority.objective}
          </p>
          <p style={{ margin: "0 0 10px", fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>
            ⚙️ <b>Поточна діяльність:</b> {cbPriority.actions}
          </p>

          <a href="/bank/cb" className="btn" style={{ background: "#0070ff", color: "#ffffff", fontWeight: "900", textDecoration: "none", fontSize: "0.85rem", padding: "8px 16px", display: "inline-block" }}>
            🏛️ Відкрити Дашборд Монетарної Політики ЦБ & ЗВР →
          </a>
        </div>
      )}

      {/* 🔬 ПОЯСНЕННЯ "ЯК БУЛО ЗДІЙСНЕНО ОСТАННЮ ДІЮ ЦБ" */}
      {!loading && (
        <div className="glass-panel" style={{
          padding: "1.5rem",
          marginBottom: "1.8rem",
          background: "#ffffff",
          border: "2px solid #0070ff",
          borderRadius: "16px"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "0.8rem" }}>
            <span style={{ fontSize: "1.5rem" }}>🔬</span>
            <div>
              <h3 style={{ margin: 0, color: "#0070ff", fontSize: "1.15rem", fontWeight: "900" }}>
                ПРОТОКОЛ ВИКОНАННЯ: ЯК ЦЕНТРАЛЬНИЙ БАНК ЗДІЙСНИВ ОСТАННЮ ДІЮ
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>
                Вичерпне економічне пояснення математики, причин та грошових потоків останнього рішення регулятора
              </p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem", marginTop: "1rem" }}>
            
            {/* 1. ПРИЧИНА ТА ЕКОНОМІЧНИЙ СТИМУЛ */}
            <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
              <div style={{ fontSize: "0.8rem", color: "#0070ff", fontWeight: "900" }}>📌 1. Причина та Економічний Тригер</div>
              <p style={{ fontSize: "0.85rem", color: "#334155", margin: "6px 0 0", lineHeight: "1.5" }}>
                {data?.lastIntervention ? data.lastIntervention.reason : `У зв'язку з інфляцією ${inflation.toFixed(1)}% та таргет-інфляцією 2.0%, регулятор застосував формулу Тейлора для коригування Облікової Ставки.`}
              </p>
            </div>

            {/* 2. МАТЕМАТИЧНИЙ МЕХАНІЗМ */}
            <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
              <div style={{ fontSize: "0.8rem", color: "#047857", fontWeight: "900" }}>📐 2. Математичний Формульний Механізм</div>
              <p style={{ fontSize: "0.85rem", color: "#334155", margin: "6px 0 0", lineHeight: "1.5" }}>
                <b>Формула Тейлора:</b> KeyRate = 5.0% + 1.5 * ({inflation.toFixed(1)}% - 2.0%) = <b>{cbRate}%</b>.<br/>
                {data?.lastIntervention ? `Обсяг угоди: ${data.lastIntervention.amount.toLocaleString()} ${data.lastIntervention.currency} при курсі ${data.lastIntervention.rateAtIntervention} Dirt/$` : "Облікова ставка автоматично оновлена на цьому тику."}
              </p>
            </div>

            {/* 3. ГРОШОВИЙ ПОТІК ТА ДЖЕРЕЛО КОШТІВ */}
            <div style={{ background: "#f8fafc", padding: "1rem", borderRadius: "12px", border: "1px solid #cbd5e1" }}>
              <div style={{ fontSize: "0.8rem", color: "#6b21a8", fontWeight: "900" }}>💳 3. Потік Ліквідності та Джерело Коштів</div>
              <p style={{ fontSize: "0.85rem", color: "#334155", margin: "6px 0 0", lineHeight: "1.5" }}>
                Використано <b>Власний Грошовий Капітал ЦБ ({dirtReserves} Dirt)</b> та Золотовалютні Резерви (${usdReserves} / €{eurReserves}). Грошова маса M2 вирівняна до {gdp} Dirt.
              </p>
            </div>

          </div>
        </div>
      )}

      <div style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ color: "var(--primary)", margin: 0, fontSize: "1.6rem" }}>🏛️ Центральний Банк Черв'яків</h1>
        <p style={{ color: "var(--text-muted)", marginTop: "4px", fontSize: "0.9rem" }}>
          Монетарна система, боротьба з інфляцією, кредити, облігації та державний резерв.
        </p>
      </div>

      {/* Вкладки */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2rem" }}>
        {TABS.map(t => (
          <button key={t} className={`btn ${tab === t ? "" : "btn-secondary"}`} onClick={() => setTab(t)} style={{ padding: "8px 16px", fontSize: "0.85rem" }}>
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {loading ? <WormLoader text="Завантаження даних ЦБ..." /> : (
        <>

          {/* ============ ОГЛЯД ============ */}
          {tab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {/* KPI метрики */}
              <div className="grid">
                {[
                  { label: "Ключова Ставка ЦБ", value: `${cbRate}%`, color: "#0070ff", icon: "📈", desc: "Правило Тейлора (динамічна ставка)" },
                  { label: "Загальний ВВП Країни", value: `${gdp} Dirt`, color: "#00ffaa", icon: "🌐", desc: "Сума монетарної бази M2" },
                  { label: "Власний Капітал Dirt ЦБ", value: `${dirtReserves} Dirt`, color: "#0284c7", icon: "💰", desc: "Витрачається ЦБ для скупівлі USD/EUR" },
                  { label: "Головна Казна Країни", value: `${treasury} Dirt`, color: "#047857", icon: "🏛️", desc: "Органічні податки видобутку та мита" },
                  { label: "Золотовалютні ЗВР ЦБ", value: `$${usdReserves} / €${eurReserves}`, color: "#6b21a8", icon: "💵", desc: "Скупка та запаси валюти ЦБ" },
                  { label: "Подушка Ліквідності ЦБ", value: `${bailoutFund} Dirt`, color: "#1d4ed8", icon: "🏦", desc: "Фонд викупу банкрутств комерційних банків" },
                  { label: "Фонд Майнінгу", value: `${miningFund} Dirt`, color: "#059669", icon: "⚡", desc: "Виплати субсидій для майнерів" },
                  { label: "Фонд Оборони", value: `${defenseFund} Dirt`, color: "#be123c", icon: "🦅", desc: "Фортифікація та ремонт гарнізонів" },
                ].map(m => (
                  <div key={m.label} className="glass-panel" style={{ padding: "1.5rem", borderLeft: `4px solid ${m.color}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>{m.label}</p>
                        <h2 style={{ margin: "8px 0 4px", color: m.color, fontSize: "1.6rem" }}>{m.value}</h2>
                        <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>{m.desc}</p>
                      </div>
                      <span style={{ fontSize: "2rem" }}>{m.icon}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Стан Антиінфляційної системи */}
              <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--primary)" }}>
                <h3 style={{ margin: "0 0 1.5rem", color: "var(--primary)" }}>⚙️ Активні Монетарні Механізми ЦБ</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {[
                    {
                      icon: "📜", name: "Антиінфляційні Облігації Ґрунту", status: "✅ Активно",
                      statusColor: "#00ff88",
                      desc: `Гравці заморожують Dirt на 15 хв під 12% річних. Вилучено з обігу: ${myBonds.reduce((a, b) => a + b.amount, 0).toLocaleString()} Dirt у вашому портфелі.`,
                      action: "Купити облігації →", onClick: () => setTab("bonds")
                    },
                    {
                      icon: "💸", name: "Прогресивний Податок на Розкіш (>50,000 Dirt)", status: "✅ Активно",
                      statusColor: "#00ff88",
                      desc: "Автоматичний 1.5% податок на надлишок понад 50,000 Dirt кожен тік. Виручка надходить у Bailout Фонд.",
                      action: null, onClick: null
                    },
                    {
                      icon: "📉", name: "Обов'язкові Резерви Банків (RRR 25%)", status: "✅ Активно",
                      statusColor: "#00ff88",
                      desc: "Комерційні банки зобов'язані підтримувати резерв. ЦБ може підвищити до 40% при загрозі інфляції.",
                      action: "Переглянути банки →", onClick: () => setTab("banks")
                    },
                    {
                      icon: "🔥", name: "Ринкові Аукціони ЦБ (Money Burning)", status: "🔄 Авто-тік",
                      statusColor: "#ffb000",
                      desc: "Системні черв'яки виставляються на ринок. Кошти з продажів і спалених лотів вилучаються з обігу.",
                      action: "Перейти на ринок →", onClick: () => window.location.href = "/marketplace"
                    },
                    {
                      icon: "📈", name: "Кількісне Посилення (QT — Quantitative Tightening)", status: cb && parseFloat(cb.usdRate) > 75 ? "⚠️ Активовано!" : "✅ В очікуванні",
                      statusColor: cb && parseFloat(cb.usdRate) > 75 ? "#ff3333" : "#00ff88",
                      desc: "При інфляції понад 75 Dirt/$: ЦБ продає черв'яків з резерву та вилучає Dirt. Захист від гіперінфляції.",
                      action: "Переглянути резерв →", onClick: () => setTab("reserve")
                    },
                  ].map(m => (
                    <div key={m.name} style={{
                      display: "flex", gap: "1.2rem", alignItems: "flex-start",
                      padding: "1rem 1.2rem", borderRadius: "12px", background: "rgba(0,0,0,0.03)",
                      border: "1px solid var(--border)"
                    }}>
                      <span style={{ fontSize: "2rem", flexShrink: 0 }}>{m.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                          <h4 style={{ margin: 0 }}>{m.name}</h4>
                          <span style={{ background: m.statusColor + "22", color: m.statusColor, border: `1px solid ${m.statusColor}66`, padding: "2px 10px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold", whiteSpace: "nowrap" }}>
                            {m.status}
                          </span>
                        </div>
                        <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: "1.5" }}>{m.desc}</p>
                        {m.action && m.onClick && (
                          <button onClick={m.onClick} style={{ marginTop: "8px", background: "none", border: "none", color: "var(--primary)", fontSize: "0.85rem", cursor: "pointer", padding: 0, fontWeight: "bold" }}>
                            {m.action}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Індикатор стану економіки */}
              {cb && (
                <div className="glass-panel" style={{ padding: "2rem" }}>
                  <h3 style={{ margin: "0 0 1.5rem" }}>🌡️ Індикатор Інфляційного Ризику</h3>
                  {(() => {
                    const rate = Number(cbRate);
                    let level = "🟢 НОРМАЛЬНА";
                    let color = "#00ff88";
                    let width = 25;
                    if (rate > 20) { level = "🔴 ГІПЕРІНФЛЯЦІЯ"; color = "#ff3333"; width = 95; }
                    else if (rate > 14) { level = "🟠 ВИСОКА ІНФЛЯЦІЯ"; color = "#ff6600"; width = 70; }
                    else if (rate > 9) { level = "🟡 ПОМІРНА ІНФЛЯЦІЯ"; color = "#ffb000"; width = 50; }
                    else if (rate > 5) { level = "🔵 УВАГА"; color = "#0070ff"; width = 35; }
                    return (
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                          <span style={{ fontWeight: "bold", color }}>Ставка ЦБ {cbRate}% → {level}</span>
                          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Ключова ставка &gt; 20% = загроза деномінації</span>
                        </div>
                        <div style={{ width: "100%", height: "16px", background: "rgba(0,0,0,0.08)", borderRadius: "8px", overflow: "hidden" }}>
                          <div style={{ width: `${width}%`, height: "100%", background: `linear-gradient(90deg, #00ff88, ${color})`, transition: "width 1s ease", borderRadius: "8px" }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          <span>0% — Дефляція</span><span>10% — Норма</span><span>20%+ — Криза</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* ============ ОБЛІГАЦІЇ ============ */}
          {tab === "bonds" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--secondary)" }}>
                <h3 style={{ margin: "0 0 0.5rem", color: "var(--secondary)" }}>📜 Антиінфляційні Облігації Ґрунту</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "0 0 1.5rem", lineHeight: "1.6" }}>
                  Державні облігації — ваш внесок у боротьбу з інфляцією та стабільний пасивний прибуток.
                  Ваші кошти <b>заморожуються на 15 хвилин</b> (= 15 черв'ячних днів), після чого ЦБ повертає вам <b>+12% прибутку автоматично</b>.
                  Це вилучає зайву грошову масу з ринку і стабілізує ціни на черв'яків.
                </p>
                <div style={{ display: "flex", gap: "1rem", maxWidth: "480px", flexWrap: "wrap" }}>
                  <input type="number" value={bondAmount} onChange={e => setBondAmount(Number(e.target.value))} min={500} step={500} style={{ flex: 1 }} placeholder="Сума (мін. 500)" />
                  <button className="btn" onClick={() => post({ action: "BUY_BOND", amount: bondAmount })} disabled={submitting || !session}>
                    {submitting ? "⏳..." : "Придбати Облігації"}
                  </button>
                </div>
                {!session && <p style={{ color: "#ffb000", marginTop: "8px", fontSize: "0.85rem" }}>⚠️ Для купівлі облігацій потрібно увійти в систему</p>}
              </div>

              {myBonds.length > 0 && (
                <div className="glass-panel" style={{ padding: "2rem" }}>
                  <h3 style={{ margin: "0 0 1rem" }}>Ваш Портфель Облігацій ({myBonds.length})</h3>
                  <div className="grid">
                    {myBonds.map(b => {
                      const due = new Date(b.dueDate);
                      const now = new Date();
                      const secsLeft = Math.max(0, Math.floor((due.getTime() - now.getTime()) / 1000));
                      const payout = Math.round(b.amount * 1.12);
                      return (
                        <div key={b.id} className="glass-panel" style={{ padding: "1.2rem", border: "1px solid var(--secondary)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                            <span style={{ fontWeight: "bold" }}>{b.amount.toLocaleString()} Dirt</span>
                            <span style={{ color: "#00ff88", fontWeight: "bold" }}>+12%</span>
                          </div>
                          <p style={{ margin: "0 0 4px", fontSize: "0.85rem", color: "var(--text-muted)" }}>Виплата: <b>{payout.toLocaleString()} Dirt</b></p>
                          <p style={{ margin: 0, fontSize: "0.8rem", color: secsLeft < 30 ? "#00ff88" : "var(--primary)" }}>
                            {secsLeft === 0 ? "✅ Виплата скоро!" : `⏳ До виплати: ~${secsLeft} сек`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============ БАНКИ ============ */}
          {tab === "banks" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 0.5rem" }}>🏛️ Регуляторна Довідка: RRR (Обов'язкові Резерви)</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.6" }}>
                  Всі комерційні банки зобов'язані підтримувати мінімальний резерв. Норматив ЦБ: <b>25% активів</b> (при загрозі інфляції — 40%).
                  Банки з резервом &lt;1000 Dirt вважаються банкрутами і закриваються регулятором. 
                  Аби відкрити власний банк, потрібно <b>50,000 Dirt</b> ліцензія + початковий резерв.
                </p>
              </div>

              {/* Список активних банків */}
              <div>
                <h3 style={{ marginBottom: "1rem" }}>Активні Комерційні Банки ({activeBanks.length})</h3>
                {activeBanks.length === 0 ? (
                  <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
                    <p>Поки що жоден гравець не заснував банк. Будьте першим!</p>
                  </div>
                ) : (
                  <div className="grid">
                    {activeBanks.map(b => (
                      <div key={b.id} className="glass-panel" style={{ padding: "1.5rem", border: "2px solid var(--primary)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                          <div>
                            <h3 style={{ margin: 0, color: "var(--primary)" }}>🏦 {b.name}</h3>
                            <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                              Власник: 👤 {b.owner?.username || "Система"}
                            </p>
                          </div>
                          <span style={{ background: "#00ff8822", color: "#00ff88", border: "1px solid #00ff8866", padding: "3px 10px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold" }}>
                            ✅ Активний
                          </span>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "0.9rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)" }}>Резерв:</span>
                            <b>{Math.floor(b.reserve).toLocaleString()} Dirt</b>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)" }}>Ставка кредиту:</span>
                            <b style={{ color: "var(--primary)" }}>{b.interestRate}%</b>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                            <span style={{ color: "var(--text-muted)" }}>Кредитів видано:</span>
                            <b style={{ color: "#000" }}>
                              {((b.loans?.length || 0) + (b.wormLoans?.length || 0))} 
                              <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: "normal", marginLeft: "4px" }}>
                                (👨‍💼 {b.loans?.length || 0} | 🪱 {b.wormLoans?.length || 0})
                              </span>
                            </b>
                          </div>
                        </div>
                        {/* Панель резерву */}
                        <div style={{ marginTop: "0.8rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "4px" }}>
                            <span>Резерв:</span>
                            <span>{Math.min(100, Math.round(b.reserve / 1000))}%</span>
                          </div>
                          <div style={{ width: "100%", height: "6px", background: "rgba(0,0,0,0.08)", borderRadius: "3px", overflow: "hidden" }}>
                            <div style={{ width: `${Math.min(100, b.reserve / 1000)}%`, height: "100%", background: "var(--primary)", borderRadius: "3px" }} />
                          </div>
                        </div>

                        {/* Кнопка закриття (Лише для власника цього банку) */}
                        {b.ownerId === (session?.user as any)?.id && (
                          <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "8px" }}>
                            <Link 
                              href="/bank-management"
                              className="btn"
                              style={{ width: "100%", padding: "8px", fontSize: "0.85rem", background: "var(--primary)", color: "#fff", textDecoration: "none", textAlign: "center" }}
                            >
                              ⚙️ Керування моїм банком
                            </Link>
                            <button
                              className="btn btn-secondary"
                              onClick={() => post({ action: "CLOSE_BANK", bankId: b.id })}
                              disabled={submitting}
                              style={{ width: "100%", padding: "6px", fontSize: "0.78rem", color: "#ff3355", border: "1px solid rgba(255,51,85,0.3)" }}
                            >
                              🛑 Закрити Власний Банк
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Банкрути */}
              {bankruptBanks.length > 0 && (
                <div>
                  <h3 style={{ marginBottom: "1rem", color: "var(--rarity-boss)" }}>💀 Банкрути / Закриті ЦБ ({bankruptBanks.length})</h3>
                  <div className="grid">
                    {bankruptBanks.map(b => (
                      <div key={b.id} className="glass-panel" style={{ padding: "1.5rem", border: "2px solid var(--rarity-boss)", opacity: 0.7 }}>
                        <h3 style={{ margin: "0 0 0.5rem", color: "var(--rarity-boss)" }}>🏚️ {b.name}</h3>
                        <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
                          {b.isBankrupt ? "Банкрут (резерв вичерпано)" : "Закрито регулятором ЦБ"}
                        </p>
                        <p style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>Залишок: {Math.floor(b.reserve).toLocaleString()} Dirt</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Заснувати банк */}
              {session && (
                <div className="glass-panel" style={{ padding: "2rem", border: "1px dashed var(--primary)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
                    <h3 style={{ margin: 0 }}>🏗️ Заснувати Власний Банк</h3>
                    <a href="/bank-management" className="btn btn-secondary" style={{ textDecoration: "none", padding: "6px 12px", fontSize: "0.85rem", border: "1px solid var(--primary)", color: "var(--primary)" }}>
                      ⚙️ Керування моїм банком
                    </a>
                  </div>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
                    Вартість ліцензії: <b>50,000 Dirt</b> + початковий резерв. Ваш банк зможе видавати кредити та отримувати відсотки.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "480px" }}>
                    <input placeholder="Назва банку" value={newBankName} onChange={e => setNewBankName(e.target.value)} />
                    <div style={{ display: "flex", gap: "1rem" }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Відсоткова Ставка (%)</label>
                        <input type="number" value={newBankRate} onChange={e => setNewBankRate(Number(e.target.value))} min={3} max={30} step={0.5} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Початковий Резерв (Dirt)</label>
                        <input type="number" value={newBankReserve} onChange={e => setNewBankReserve(Number(e.target.value))} min={10000} step={1000} />
                      </div>
                    </div>
                    <button className="btn" onClick={createBank} disabled={submitting || !newBankName}>
                      {submitting ? "⏳ Засновуємо..." : `🏦 Заснувати банк (${(50000 + newBankReserve).toLocaleString()} Dirt)`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============ КРЕДИТИ ============ */}
          {tab === "loans" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1rem" }}>💳 Взяти Кредит</h3>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem", lineHeight: "1.6" }}>
                  Кредити видаються на <b>5 хвилин</b> (= 5 черв'ячних днів). При простроченні — конфіскація черв'яків!
                  Ставка ЦБ: <b>{cbRate}%</b>. Комерційні банки мають власні ставки.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "480px" }}>
                  <div>
                    <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Сума кредиту (Dirt)</label>
                    <input type="number" value={loanAmount} onChange={e => setLoanAmount(Number(e.target.value))} min={100} max={50000} />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "block", marginBottom: "4px" }}>Оберіть кредитора</label>
                    <select
                      style={{ width: "100%", padding: "12px 16px", borderRadius: "8px", border: "1px solid var(--border)", background: "rgba(255,255,255,0.8)" }}
                      value={selectedBankId}
                      onChange={e => setSelectedBankId(e.target.value)}
                    >
                      <option value="">🏛️ Центральний Банк ({cbRate}%)</option>
                      {activeBanks.map(b => (
                        <option key={b.id} value={b.id}>
                          🏦 {b.name} ({b.interestRate}%)
                        </option>
                      ))}
                    </select>
                  </div>
                  <button className="btn" onClick={() => post({ action: "TAKE", amount: loanAmount, bankId: selectedBankId || null })} disabled={submitting || !session}>
                    {submitting ? "⏳ Обробка..." : "Отримати кредит"}
                  </button>
                  {!session && <p style={{ color: "#ffb000", fontSize: "0.85rem" }}>⚠️ Увійдіть для отримання кредиту</p>}
                </div>
              </div>

              {/* 📩 Заявки на Кредити для Власника Банку */}
              {myLoans.filter(l => l.status === "PENDING").length > 0 && (
                <div className="glass-panel" style={{ padding: "1.5rem", background: "#fff7ed", border: "2px solid #f97316", borderRadius: "14px" }}>
                  <h4 style={{ margin: "0 0 0.5rem", color: "#c2410c", fontWeight: "900" }}>📩 Запити на Кредит Очікують Вашої Ухвали</h4>
                  <p style={{ fontSize: "0.85rem", color: "#431407", margin: "0 0 1rem" }}>
                    Як власник приватного банку, ви мусите особисто затвердити або відхилити запити гравців на кредит.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {myLoans.filter(l => l.status === "PENDING").map(l => (
                      <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ffffff", padding: "12px", borderRadius: "10px", border: "1px solid #fed7aa" }}>
                        <div>
                          <b style={{ color: "#000" }}>{l.amount.toLocaleString()} Dirt</b>
                          <span style={{ fontSize: "0.8rem", color: "#64748b", marginLeft: "8px" }}>під {l.interestRate}%</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button className="btn" onClick={() => post({ action: "APPROVE_LOAN", loanId: l.id })} style={{ background: "#16a34a", color: "#fff", padding: "6px 12px", fontSize: "0.8rem" }}>
                            ✅ Затвердити
                          </button>
                          <button className="btn" onClick={() => post({ action: "REJECT_LOAN", loanId: l.id })} style={{ background: "#dc2626", color: "#fff", padding: "6px 12px", fontSize: "0.8rem" }}>
                            ❌ Відхилити
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {myLoans.length > 0 && (
                <div className="glass-panel" style={{ padding: "2rem" }}>
                  <h3 style={{ margin: "0 0 1rem", color: "var(--rarity-boss)" }}>⚠️ Ваші Активні Кредити ({myLoans.length})</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {myLoans.map(loan => {
                      const due = new Date(loan.dueDate);
                      const now = new Date();
                      const overdue = now > due;
                      const secsLeft = Math.max(0, Math.floor((due.getTime() - now.getTime()) / 1000));
                      const repay = Math.round(loan.amount * (1 + loan.interestRate / 100));
                      return (
                        <div key={loan.id} className="glass-panel" style={{ padding: "1.2rem", border: `2px solid ${overdue ? "var(--rarity-boss)" : "var(--border)"}` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                            <div>
                              <b>{loan.amount.toLocaleString()} Dirt</b>
                              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginLeft: "8px" }}>від {loan.bank?.name || "ЦБ"} під {loan.interestRate}%</span>
                            </div>
                            {overdue ? (
                              <span style={{ color: "var(--rarity-boss)", fontWeight: "bold", fontSize: "0.85rem" }}>🚨 ПРОСТРОЧЕНО!</span>
                            ) : (
                              <span style={{ color: "var(--primary)", fontSize: "0.85rem" }}>⏳ Ще {secsLeft} сек</span>
                            )}
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.8rem" }}>
                            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>До повернення: <b>{repay.toLocaleString()} Dirt</b></span>
                            <button className="btn" onClick={() => post({ action: "REPAY", loanId: loan.id })} disabled={submitting} style={{ padding: "6px 16px", fontSize: "0.85rem" }}>
                              Погасити
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============ ЕКОНОМІКА ============ */}
          {tab === "economy" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1.5rem" }}>📚 Як Влаштована Економіка Черв'яків</h3>
                {[
                  {
                    q: "Звідки беруться Dirt?",
                    a: "Dirt виробляється черв'яками через hashRate. Кожен тік (60 сек) кожен черв'як приносить власнику X Dirt/хв. Більш рідкісні черв'яки мають вищий хешрейт."
                  },
                  {
                    q: "Чому ростуть ціни (інфляція)?",
                    a: "Зі зростанням загального hashRate в економіку надходить більше Dirt. Більше грошей при тій самій кількості товарів = ріст цін. ЦБ бореться з цим 5 механізмами."
                  },
                  {
                    q: "Що таке ключова ставка ЦБ?",
                    a: "Це базова відсоткова ставка для кредитів. При високих ставках кредити дорожчають — гравці беруть менше Dirt в борг. Це стримує інфляцію."
                  },
                  {
                    q: "Як я можу вплинути на економіку?",
                    a: "1) Купуйте облігації — вилучаєте гроші з обігу. 2) Засновуйте банки — контролюйте кредитний ринок. 3) Продавайте черв'яків на P2P — переміщуєте гроші між гравцями без нового емітування."
                  },
                  {
                    q: "Що буде при гіперінфляції?",
                    a: "Якщо курс перевищить 150 Dirt/$, ЦБ проводить деномінацію: назва валюти змінюється (Dirt v2.0), а баланс всіх гравців ділиться на 10. Будьте уважні!"
                  },
                ].map((faq, i) => (
                  <div key={i} style={{ marginBottom: "1.5rem", padding: "1rem 1.2rem", borderRadius: "10px", background: "rgba(0,0,0,0.03)", borderLeft: "4px solid var(--primary)" }}>
                    <h4 style={{ margin: "0 0 0.5rem", color: "var(--primary)" }}>❓ {faq.q}</h4>
                    <p style={{ margin: 0, color: "var(--text-muted)", lineHeight: "1.6", fontSize: "0.9rem" }}>{faq.a}</p>
                  </div>
                ))}
              </div>

              {/* Таблиця впливу ставки */}
              <div className="glass-panel" style={{ padding: "2rem" }}>
                <h3 style={{ margin: "0 0 1rem" }}>📊 Вплив Ключової Ставки на Економіку</h3>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--border)" }}>
                      {["Ставка ЦБ", "Стан", "Кредити", "Черв'яки", "Облігації"].map(h => (
                        <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "var(--text-muted)", fontWeight: "bold" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["0–5%", "🟢 Стабільна", "Дешеві", "Ростуть у ціні", "Низький %"],
                      ["5–10%", "🔵 Помірна", "Доступні", "Стабільні", "Середній %"],
                      ["10–15%", "🟡 Підвищена", "Дорожчають", "Ціни фіксовані", "Вигідні"],
                      ["15–20%", "🟠 Висока", "Дорогі", "Можуть дешевшати", "Дуже вигідні"],
                      ["20%+", "🔴 Криза", "Заморожені", "Волатильні", "Критично вигідні"],
                    ].map(([rate, state, loans, worms, bonds], i) => (
                      <tr key={i} style={{ borderBottom: "1px solid var(--border)", background: cbRate >= rate.split("–")[0] && cbRate < (rate.split("–")[1] || "999") ? "rgba(0,112,255,0.05)" : "transparent" }}>
                        <td style={{ padding: "10px 12px", fontWeight: "bold" }}>{rate}</td>
                        <td style={{ padding: "10px 12px" }}>{state}</td>
                        <td style={{ padding: "10px 12px", color: "var(--text-muted)" }}>{loans}</td>
                        <td style={{ padding: "10px 12px", color: "var(--text-muted)" }}>{worms}</td>
                        <td style={{ padding: "10px 12px", color: "var(--text-muted)" }}>{bonds}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============ РЕЗЕРВ ============ */}
          {tab === "reserve" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              <div className="glass-panel" style={{ padding: "2rem", border: "2px solid var(--rarity-anichkin)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
                  <div>
                    <h3 style={{ margin: 0, color: "var(--rarity-anichkin)" }}>🐛 Стратегічний Золото-Черв'ячний Резерв ЦБ</h3>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "6px", maxWidth: "600px", lineHeight: "1.6" }}>
                      Черв'яки конфісковані ЦБ за прострочені кредити або викуплені у рамках Quantitative Tightening.
                      Вони забезпечують стабільність валюти — як золотий резерв у реальних банках.
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "1.8rem", fontWeight: "bold", color: "var(--rarity-anichkin)" }}>{cbReserveWorms.length} 🐛</div>
                    <div style={{ fontSize: "0.85rem", color: "var(--primary)" }}>⚡ {Math.round(reserveHash)} Dirt/хв</div>
                  </div>
                </div>
              </div>

              {cbReserveWorms.length === 0 ? (
                <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
                  У резерві ЦБ поки що немає черв'яків. Вони з'являться після перших конфіскацій або QT-інтервенцій.
                </div>
              ) : (
                <div className="grid">
                  {cbReserveWorms.map(w => <WormCard key={w.id} worm={w} />)}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
