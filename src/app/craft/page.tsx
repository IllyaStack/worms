"use client";
import { useState, useEffect } from "react";
import WormCard from "@/components/WormCard";

export default function CraftPage() {
  const [worms, setWorms] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/worms/my')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setWorms(data);
        } else {
          setWorms([]);
        }
      })
      .catch(() => setWorms([]));
  }, []);

  const toggleSelect = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(i => i !== id));
    } else if (selected.length < 3) {
      setSelected([...selected, id]);
    }
  };

  const handleCraft = async () => {
    if (selected.length !== 3) return;
    const res = await fetch('/api/craft', {
      method: 'POST',
      body: JSON.stringify({ wormIds: selected })
    });
    if (res.ok) {
      alert("Крафт успішний!");
      window.location.reload();
    } else {
      const err = await res.json();
      alert("Помилка: " + err.message);
    }
  };

  return (
    <div className="container">
      <h2>Крафт черв'яків</h2>
      <p>Виберіть рівно 3 черв'яки однакової рідкісності для створення більш рідкісного.</p>
      
      <div style={{ margin: '2rem 0', padding: '1rem', background: 'rgba(0,0,0,0.05)', borderRadius: '8px' }}>
        <h3>Вибрано: {selected.length} / 3</h3>
        <button className="btn" onClick={handleCraft} disabled={selected.length !== 3}>Скрафтити</button>
      </div>

      <div className="grid">
        {worms.map(w => (
          <div key={w.id} style={{ border: selected.includes(w.id) ? '2px solid var(--primary)' : 'none', borderRadius: '16px' }}>
            <WormCard 
              worm={w} 
              onAction={() => toggleSelect(w.id)} 
              actionText={selected.includes(w.id) ? "Зняти вибір" : "Вибрати"} 
            />
          </div>
        ))}
      </div>
    </div>
  );
}
