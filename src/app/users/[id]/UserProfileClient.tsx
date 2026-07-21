"use client";

import { useState, useEffect } from "react";
import WormCard from "@/components/WormCard";

interface UserProfileClientProps {
  user: {
    id: string;
    username: string;
    balance: number;
    worms: any[];
  };
}

export default function UserProfileClient({ user }: UserProfileClientProps) {
  const [myWorms, setMyWorms] = useState<any[]>([]);
  const [selectedRequestedWorm, setSelectedRequestedWorm] = useState<any | null>(null);
  const [selectedOfferedWormId, setSelectedOfferedWormId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch('/api/worms/my')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setMyWorms(data);
      })
      .catch(() => setMyWorms([]));
  }, []);

  const handleSendOffer = async () => {
    if (!selectedRequestedWorm || !selectedOfferedWormId) {
      alert("Будь ласка, виберіть свого черв'яка для обміну!");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeredWormId: selectedOfferedWormId,
          requestedWormId: selectedRequestedWorm.id,
          receiverId: user.id
        })
      });

      if (res.ok) {
        alert("Пропозицію обміну успішно надіслано!");
        setSelectedRequestedWorm(null);
        setSelectedOfferedWormId("");
      } else {
        const err = await res.json();
        alert("Помилка: " + err.message);
      }
    } catch (e) {
      alert("Помилка при відправці пропозиції");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>Профіль: {user.username}</h2>
      <p>Баланс: {user.balance.toFixed(0)} Dirt</p>

      {/* Модальне вікно для створення трейду */}
      {selectedRequestedWorm && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-panel" style={{ padding: '2rem', maxWidth: '500px', width: '90%', background: '#fff' }}>
            <h3>Запропонувати обмін</h3>
            <p style={{ margin: '1rem 0' }}>
              Ви бажаєте отримати: <b>{selectedRequestedWorm.name}</b>
            </p>

            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              Оберіть вашого черв'яка на заміну:
            </label>
            <select
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                marginBottom: '1.5rem'
              }}
              value={selectedOfferedWormId}
              onChange={(e) => setSelectedOfferedWormId(e.target.value)}
            >
              <option value="">-- Оберіть черв'яка --</option>
              {myWorms.map(w => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.hashRate} Dirt/хв)
                </option>
              ))}
            </select>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedRequestedWorm(null)}>
                Скасувати
              </button>
              <button className="btn" onClick={handleSendOffer} disabled={isLoading || !selectedOfferedWormId}>
                {isLoading ? 'Надсилання...' : 'Надіслати пропозицію'}
              </button>
            </div>
          </div>
        </div>
      )}

      <h3 style={{ marginTop: '2rem' }}>Черв'яки користувача</h3>
      <div className="grid" style={{ marginTop: '1rem' }}>
        {user.worms.map(w => (
          <WormCard
            key={w.id}
            worm={w}
            onAction={() => setSelectedRequestedWorm(w)}
            actionText="Запропонувати обмін"
          />
        ))}
      </div>
    </div>
  );
}
