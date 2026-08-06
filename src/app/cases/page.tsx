"use client";

import { useState } from "react";
import WormCard from "@/components/WormCard";

const CASES = [
  { id: "TRASH", name: "Сміттєвий Бак", price: 50, icon: "🗑️", desc: "Високий шанс на нічого, або звичайного черв'яка.", color: "#94a3b8" },
  { id: "BRONZE", name: "Бронзовий Кейс", price: 200, icon: "📦", desc: "Звичайні та Рідкісні черв'яки.", color: "#cd7f32" },
  { id: "SILVER", name: "Срібний Кейс", price: 500, icon: "🥈", desc: "Більше шансів на Рідкісних черв'яків.", color: "#9ca3af" },
  { id: "GOLD", name: "Золотий Кейс", price: 1000, icon: "👑", desc: "Епічні, Легендарні черв'яки.", color: "#eab308" },
  { id: "DIAMOND", name: "Алмазний Сейф", price: 5000, icon: "💎", desc: "Гарантований Епік або вище.", color: "#38bdf8" },
  { id: "RADIOACTIVE", name: "Радіоактивна Капсула", price: 15000, icon: "☢️", desc: "Шанс на унікальних мутантів.", color: "#84cc16" },
  { id: "ALIEN", name: "Іншопланетний Артефакт", price: 50000, icon: "👽", desc: "Позаземні технології.", color: "#8b5cf6" },
  { id: "PRESIDENTIAL", name: "Президентський Резерв", price: 150000, icon: "🏛️", desc: "Еліта нації. Тільки найкращі.", color: "#dc2626" },
  { id: "DARK_MATTER", name: "Скринька Темної Матерії", price: 500000, icon: "🌌", desc: "Надзвичайно потужні екземпляри.", color: "#4c1d95" },
  { id: "ANICHKIN_SINGULARITY", name: "Сингулярність Анічкіна", price: 2000000, icon: "♾️", desc: "50% шанс на Міфічного Анічкіна, 50% втратити все.", color: "#000000" },
  { id: "QUANTUM", name: "Квантовий Колапс", price: 10000000, icon: "⚛️", desc: "Міфічні екземпляри.", color: "#06b6d4" },
  { id: "TIME_MATRIX", name: "Матриця Часу", price: 50000000, icon: "⏳", desc: "Забуті легенди з минулого.", color: "#b45309" },
  { id: "TITAN", name: "Скарб Титанів", price: 200000000, icon: "🗿", desc: "Гігантські бонуси та показники.", color: "#78716c" },
  { id: "UNIVERSE", name: "Серце Всесвіту", price: 1000000000, icon: "🌠", desc: "Найрідкісніші створіння.", color: "#f43f5e" },
  { id: "ABSOLUTE", name: "Абсолютний Максимум", price: 5000000000, icon: "🌟", desc: "Пік розвитку цивілізації черв'яків.", color: "#fbbf24" }
];

export default function CasesPage() {
  const [opening, setOpening] = useState(false);
  const [wonWorm, setWonWorm] = useState<any | null>(null);

  const handleOpenCase = async (caseType: string) => {
    setOpening(true);
    setWonWorm(null);
    try {
      const res = await fetch('/api/cases/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseType })
      });

      const data = await res.json();
      if (res.ok) {
        setWonWorm(data.worm);
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка при відкритті кейса");
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="container">
      <h2>Скриньки та Кейси за Землю (Dirt)</h2>
      <p style={{ color: 'var(--text-muted)' }}>Випробуйте свою удачу та виграйте рідкісних черв'яків або навіть Анічкіна!</p>

      {wonWorm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', background: '#fff', maxWidth: '400px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ color: 'var(--primary)' }}>🎉 Вітаємо з виграшем! 🎉</h2>
            <div style={{ margin: '1.5rem 0' }}>
              <WormCard worm={wonWorm} />
            </div>
            <button className="btn" onClick={() => setWonWorm(null)}>Чудово!</button>
          </div>
        </div>
      )}

      <div className="grid" style={{ marginTop: '2rem' }}>
        {CASES.map((c) => (
          <div key={c.id} className="glass-panel" style={{ padding: '2rem', textAlign: 'center', border: `2px solid ${c.color}` }}>
            <div style={{ fontSize: '4rem' }}>{c.icon}</div>
            <h3 style={{ color: c.color }}>{c.name}</h3>
            <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>{c.desc}</p>
            <p className="text-gradient" style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '1.5rem', color: c.color }}>
              {c.price.toLocaleString()} Dirt
            </p>
            <button 
              className="btn" 
              onClick={() => handleOpenCase(c.id)} 
              disabled={opening}
              style={{ background: c.color, color: c.id === "ANICHKIN_SINGULARITY" ? "#fff" : "#000" }}
            >
              {opening ? 'Відкриваємо...' : 'Відкрити Кейс'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
