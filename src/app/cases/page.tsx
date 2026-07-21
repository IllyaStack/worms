"use client";

import { useState } from "react";
import WormCard from "@/components/WormCard";

export default function CasesPage() {
  const [opening, setOpening] = useState(false);
  const [wonWorm, setWonWorm] = useState<any | null>(null);

  const handleOpenCase = async (caseType: "BRONZE" | "GOLD") => {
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
          <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', background: '#fff', maxWidth: '400px', width: '90%' }}>
            <h2 style={{ color: 'var(--primary)' }}>🎉 Вітаємо з виграшем! 🎉</h2>
            <div style={{ margin: '1.5rem 0' }}>
              <WormCard worm={wonWorm} />
            </div>
            <button className="btn" onClick={() => setWonWorm(null)}>Чудово!</button>
          </div>
        </div>
      )}

      <div className="grid" style={{ marginTop: '2rem' }}>
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
          <div style={{ fontSize: '4rem' }}>📦</div>
          <h3>Бронзовий Кейс</h3>
          <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>Містить Звичайних або Рідкісних черв'яків.</p>
          <p className="text-gradient" style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>200 Dirt</p>
          <button className="btn" onClick={() => handleOpenCase('BRONZE')} disabled={opening}>
            {opening ? 'Відкриваємо...' : 'Відкрити Кейс'}
          </button>
        </div>

        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', border: '2px solid var(--rarity-legendary)' }}>
          <div style={{ fontSize: '4rem' }}>👑</div>
          <h3 style={{ color: 'var(--rarity-legendary)' }}>Золотий Кейс</h3>
          <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>Епічні, Легендарні черв'яки або шанси на Анічкіна!</p>
          <p className="text-gradient" style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>1000 Dirt</p>
          <button className="btn" onClick={() => handleOpenCase('GOLD')} disabled={opening}>
            {opening ? 'Відкриваємо...' : 'Відкрити Кейс'}
          </button>
        </div>
      </div>
    </div>
  );
}
