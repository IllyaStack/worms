"use client";

import { useEffect, useState } from "react";
import WormCard from "@/components/WormCard";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Inventory() {
  const [worms, setWorms] = useState<any[]>([]);
  const [equipments, setEquipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEquip, setSelectedEquip] = useState<any | null>(null);
  const [sellingWorm, setSellingWorm] = useState<any | null>(null);
  const [sellPrice, setSellPrice] = useState<number>(300);
  
  // Пагінація черв'яків
  const [currentPage, setCurrentPage] = useState(1);
  const wormsPerPage = 6;

  const { data: session, status } = useSession();
  const router = useRouter();

  const fetchData = async () => {
    try {
      const [wRes, eRes] = await Promise.all([
        fetch("/api/worms/my"),
        fetch("/api/equipment/my")
      ]);
      if (wRes.ok) setWorms(await wRes.json());
      if (eRes.ok) setEquipments(await eRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEquip = async (equipmentId: string, wormId: string | null) => {
    try {
      const res = await fetch('/api/equipment/equip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equipmentId, wormId })
      });
      if (res.ok) {
        setSelectedEquip(null);
        fetchData();
      } else {
        alert("Помилка при екіпіруванні");
      }
    } catch (e) {
      alert("Помилка при екіпіруванні");
    }
  };

  const handleToggleSell = async (worm: any) => {
    if (worm.isForSale) {
      try {
        const res = await fetch('/api/worms/sell', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ wormId: worm.id, isForSale: false })
        });
        if (res.ok) fetchData();
      } catch (e) {}
    } else {
      setSellingWorm(worm);
      setSellPrice(Math.round(worm.hashRate * 50));
    }
  };

  const handleConfirmSell = async () => {
    if (!sellingWorm || sellPrice <= 0) return;
    try {
      const res = await fetch('/api/worms/sell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wormId: sellingWorm.id,
          price: sellPrice,
          isForSale: true
        })
      });
      if (res.ok) {
        alert("Черв'яка виставлено на ринок P2P!");
        setSellingWorm(null);
        fetchData();
      } else {
        const data = await res.json();
        alert("Помилка: " + data.message);
      }
    } catch (e) {}
  };

  if (status === "loading" || loading) {
    return <div style={{ textAlign: 'center', marginTop: '3rem' }}>Завантаження інвентаря...</div>;
  }

  const totalHashRate = worms.reduce((acc, w) => {
    const equipBonus = w.equipment ? w.equipment.bonusRate : 0;
    return acc + w.hashRate + equipBonus;
  }, 0);

  const totalPages = Math.ceil(worms.length / wormsPerPage) || 1;
  const paginatedWorms = worms.slice((currentPage - 1) * wormsPerPage, currentPage * wormsPerPage);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--primary)' }}>Мій Інвентар</h1>
        <div className="glass-panel" style={{ padding: '10px 20px', borderRadius: '10px' }}>
          Загальний виробіток: <strong className="text-gradient">{totalHashRate.toFixed(1)} Dirt/хв</strong>
        </div>
      </div>

      {/* Модальне вікно P2P продажу */}
      {sellingWorm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="glass-panel" style={{ padding: '2rem', maxWidth: '450px', width: '90%', background: '#fff' }}>
            <h3>Продати {sellingWorm.name} на ринку P2P</h3>
            <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>Вкажіть власну ціну в Dirt, за яку інші гравці зможуть його купити:</p>

            <input
              type="number"
              value={sellPrice}
              onChange={(e) => setSellPrice(Number(e.target.value))}
              min={10}
              style={{ marginBottom: '1.5rem' }}
            />

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setSellingWorm(null)}>Скасувати</button>
              <button className="btn" onClick={handleConfirmSell}>Виставити на продажу</button>
            </div>
          </div>
        </div>
      )}

      {/* Модальне вікно вибору черв'яка для екіпірування */}
      {selectedEquip && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="glass-panel" style={{ padding: '2rem', maxWidth: '450px', width: '90%', background: '#fff' }}>
            <h3>Одягти {selectedEquip.name} (+{selectedEquip.bonusRate})</h3>
            <p style={{ margin: '1rem 0', color: 'var(--text-muted)' }}>Оберіть черв'яка, якому ви хочете надати це екіпірування:</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
              {worms.map(w => (
                <button
                  key={w.id}
                  className="btn btn-secondary"
                  style={{ justifyContent: 'space-between', display: 'flex', width: '100%', textAlign: 'left' }}
                  onClick={() => handleEquip(selectedEquip.id, w.id)}
                >
                  <span>{w.name} ({w.hashRate} Dirt/хв)</span>
                  <span style={{ color: 'var(--primary)' }}>Одягти</span>
                </button>
              ))}
            </div>

            <button className="btn btn-secondary" onClick={() => setSelectedEquip(null)}>Скасувати</button>
          </div>
        </div>
      )}

      {/* Екіпірування */}
      <h2 style={{ marginBottom: '1rem', fontSize: '1.4rem' }}>🛠️ Моє Екіпірування ({equipments.length})</h2>
      {equipments.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>У вас немає екіпірування. Купіть його у вкладці "Ринок -&gt; Екіпірування".</p>
      ) : (
        <div className="grid" style={{ marginBottom: '3rem' }}>
          {equipments.map(equip => (
            <div key={equip.id} className="glass-panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h4 style={{ margin: 0, color: 'var(--primary)' }}>🛠️ {equip.name}</h4>
              <p style={{ fontSize: '0.9rem' }}>Бонус: <b>+{equip.bonusRate} Dirt/хв</b></p>
              {equip.worm ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Одягнуто на: <b>{equip.worm.name}</b>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => handleEquip(equip.id, null)}
                    style={{ marginTop: '0.5rem', width: '100%', padding: '4px', fontSize: '0.8rem' }}
                  >
                    Зняти
                  </button>
                </div>
              ) : (
                <button 
                  className="btn" 
                  onClick={() => setSelectedEquip(equip)}
                  style={{ marginTop: 'auto', padding: '6px' }}
                >
                  Одягти на черв'яка
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Черв'яки з Пагінацією */}
      <h2 style={{ marginBottom: '1rem', fontSize: '1.4rem' }}>🐛 Мої Черв'яки ({worms.length})</h2>
      {worms.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          У вас ще немає черв'яків. Перейдіть на ринок, щоб купити свого першого!
        </div>
      ) : (
        <>
          <div className="grid">
            {paginatedWorms.map(worm => (
              <WormCard
                key={worm.id}
                worm={worm}
                onAction={() => handleToggleSell(worm)}
                actionText={worm.isForSale ? "Зняти з продажу P2P" : "Продати на ринку P2P"}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2.5rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                ◀ Попередня
              </button>
              
              <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--primary)' }}>
                Сторінка {currentPage} з {totalPages}
              </span>

              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Наступна ▶
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
