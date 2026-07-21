"use client";

import Link from "next/link";

export default function GuidePage() {
  return (
    <div className="container">
      <h2>📖 Повний Довідник: Як Працює Економіка та Фінансові Ризики</h2>
      <p style={{ color: "var(--text-muted)" }}>Офіційні правила, формули виробітку, витрати на утримання та механіка захисту від інфляції.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginTop: "2rem" }}>
        
        {/* 1. Виробіток та Досвід */}
        <div className="glass-panel" style={{ padding: "2rem" }}>
          <h3>🐛 1. Майнінг Землі, Досвід (XP) та Рівні Черв'яків</h3>
          <p style={{ marginTop: "0.5rem", lineHeight: "1.6" }}>
            Кожен черв'як щохвилини видобуває Землю (`Dirt`). Працюючі черв'яки накопичують **+5 XP щохвилини**.
            Кожні 100 XP черв'як підвищує свій рівень (**Level Up**), що назавжди збільшує його виробіток на **+10%**.
          </p>
        </div>

        {/* 2. Витрати на Утримання */}
        <div className="glass-panel" style={{ padding: "2rem", borderLeft: "5px solid var(--primary)" }}>
          <h3>💸 2. Обов'язкові Витрати на Утримання (Upkeep Costs)</h3>
          <p style={{ marginTop: "0.5rem", lineHeight: "1.6" }}>
            Для забезпечення стійкості економіки кожна організація має щохвилинні операційні витрати:
          </p>
          <ul style={{ marginTop: "0.8rem", paddingLeft: "1.2rem", lineHeight: "1.8" }}>
            <li><b>Коаліції:</b> <b>50 Dirt/хв</b> списується з казны коаліції. При вичерпанні казны коаліцію може бути розформовано.</li>
            <li><b>Комерційні Банки:</b> <b>100 Dirt/хв</b> списується з резерву банку. При вичерпанні резервів банк стає банкрутом.</li>
            <li><b>Приватні Газети:</b> <b>25 Dirt/хв</b> списується з балансу власника. При нестачі коштів газета призупиняє випуск.</li>
          </ul>
        </div>

        {/* 3. Кредити та Боргові Ризики */}
        <div className="glass-panel" style={{ padding: "2rem", borderLeft: "5px solid var(--rarity-boss)" }}>
          <h3>🚨 3. Кредити та Ризики Невиплати</h3>
          <p style={{ marginTop: "0.5rem", lineHeight: "1.6" }}>
            Усі кредити видаються строго на <b>5 хвилин</b>:
          </p>
          <ul style={{ marginTop: "0.8rem", paddingLeft: "1.2rem", lineHeight: "1.8" }}>
            <li>Якщо кредит не погашено вчасно, виконавча служба **конфіскує черв'яка** боржника у рахунок сплати.</li>
            <li>Якщо у боржника немає черв'яків — акаунт підпадає під **тимчасовий бан (5 хвилин)**.</li>
          </ul>
        </div>

        {/* 4. ВВП та Інфляція */}
        <div className="glass-panel" style={{ padding: "2rem" }}>
          <h3>🌐 4. ВВП (GDP) та Інфляційне Регулювання</h3>
          <p style={{ marginTop: "0.5rem", lineHeight: "1.6" }}>
            <b>ВВП (GDP)</b> враховує 100% усіх активів країни: баланси гравців + резерви банків + казна коаліцій + фонд ЦБ + капіталізацію черв'яків.
            При стрибках курсу долара/євро вище 150 ЦБ проводить **деномінацію** та запускає нову версію валюти (`Dirt v2.0`).
          </p>
        </div>

        <div style={{ textAlign: "center", marginTop: "1rem" }}>
          <Link href="/agency" className="btn">
            🛡️ Перейти в Агентство Оцінки Ризиків
          </Link>
        </div>

      </div>
    </div>
  );
}
