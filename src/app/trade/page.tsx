"use client";
import { useState, useEffect } from "react";

export default function TradePage() {
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/trade').then(r => r.json()).then(data => {
      setIncoming(data.incoming || []);
      setOutgoing(data.outgoing || []);
    });
  }, []);

  const handleAction = async (id: string, action: string) => {
    await fetch('/api/trade', {
      method: 'PUT',
      body: JSON.stringify({ offerId: id, action })
    });
    window.location.reload();
  };

  return (
    <div className="container">
      <h2>Мої обміни</h2>
      
      <h3 style={{ marginTop: '2rem' }}>Вхідні пропозиції</h3>
      {incoming.length === 0 ? <p>Немає пропозицій</p> : (
        <div className="grid">
          {incoming.map(offer => (
            <div key={offer.id} className="glass-panel" style={{ padding: '1rem' }}>
              <p>Від: <b>{offer.sender.username}</b></p>
              <p>Він пропонує: {offer.offeredWorm.name}</p>
              <p>Він хоче: {offer.requestedWorm.name}</p>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button className="btn" onClick={() => handleAction(offer.id, 'ACCEPT')}>Прийняти</button>
                <button className="btn btn-secondary" onClick={() => handleAction(offer.id, 'REJECT')}>Відхилити</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3 style={{ marginTop: '2rem' }}>Вихідні пропозиції</h3>
      {outgoing.length === 0 ? <p>Немає пропозицій</p> : (
        <div className="grid">
          {outgoing.map(offer => (
            <div key={offer.id} className="glass-panel" style={{ padding: '1rem' }}>
              <p>Кому: <b>{offer.receiver.username}</b></p>
              <p>Ви пропонуєте: {offer.offeredWorm.name}</p>
              <p>Ви хочете: {offer.requestedWorm.name}</p>
              <p>Статус: {offer.status}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
