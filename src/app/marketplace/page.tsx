"use client";

import { useEffect, useState } from "react";
import WormCard from "@/components/WormCard";
import WormLoader from "@/components/WormLoader";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Marketplace() {
  const [tab, setTab] = useState<"worms" | "equipment" | "p2p">("worms");
  const [worms, setWorms] = useState<any[]>([]);
  const [equipments, setEquipments] = useState<any[]>([]);
  const [p2pWorms, setP2pWorms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(15);
  
  // Пагінація
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const { data: session } = useSession();
  const router = useRouter();

  const fetchData = async () => {
    try {
      if (tab === "worms") {
        const res = await fetch("/api/worms/market");
        if (res.ok) setWorms(await res.json());
      } else if (tab === "equipment") {
        const res = await fetch("/api/equipment");
        if (res.ok) setEquipments(await res.json());
      } else if (tab === "p2p") {
        const res = await fetch("/api/worms/p2p");
        if (res.ok) setP2pWorms(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setCurrentPage(1);
    fetchData();
  }, [tab]);

  // Зворотний таймер ротації товарів на ринку
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchData();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [tab]);

  const handleBuyWorm = async (wormId: string) => {
    if (!session) {
      router.push("/login");
      return;
    }
    
    setBuyingId(wormId);
    try {
      const res = await fetch("/api/worms/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wormId })
      });
      
      const data = await res.json();
      if (res.ok) {
        alert("Черв'яка успішно придбано!");
        fetchData();
      } else {
        alert(data.message || "Помилка покупки");
      }
    } catch (e) {
      alert("Сталася помилка при покупці");
    } finally {
      setBuyingId(null);
    }
  };

  const handleBuyEquipment = async (equipmentId: string) => {
    if (!session) {
      router.push("/login");
      return;
    }
    
    setBuyingId(equipmentId);
    try {
      const res = await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ equipmentId })
      });
      
      const data = await res.json();
      if (res.ok) {
        alert("Екіпірування успішно придбано!");
        fetchData();
      } else {
        alert(data.message || "Помилка покупки");
      }
    } catch (e) {
      alert("Сталася помилка при покупці");
    } finally {
      setBuyingId(null);
    }
  };

  // Розрахунок пагінації
  const currentItemsList = tab === "worms" ? worms : tab === "equipment" ? equipments : p2pWorms;
  const totalPages = Math.ceil(currentItemsList.length / itemsPerPage) || 1;
  const paginatedItems = currentItemsList.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ color: 'var(--primary)', margin: 0 }}>Маркетплейс</h1>
          <span style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 'bold' }}>
            ⏳ Наступне авто-поповнення лотів через: <b style={{ fontSize: '1rem', color: '#ffcc00' }}>{countdown} сек</b>
          </span>
        </div>

        {/* Переключатель вкладок */}
        <div style={{ display: 'flex', gap: '0.8rem', overflowX: 'auto' }}>
          <button 
            className={`btn ${tab === 'worms' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('worms')}
          >
            🐛 Системні Черв'яки
          </button>
          <button 
            className={`btn ${tab === 'equipment' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('equipment')}
          >
            🛠️ Екіпірування
          </button>
          <button 
            className={`btn ${tab === 'p2p' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('p2p')}
          >
            🏷️ Вживані від Гравців (P2P)
          </button>
        </div>
      </div>

      {loading ? (
        <WormLoader text="Завантаження товарів маркетплейсу..." />
      ) : tab === "worms" ? (
        worms.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            На ринку системних черв'яків поки що порожньо. Зачекайте ротації лотів!
          </div>
        ) : (
          <div className="grid">
            {paginatedItems.map(worm => (
              <WormCard 
                key={worm.id} 
                worm={worm} 
                onAction={handleBuyWorm} 
                actionText="Купити" 
                isActionLoading={buyingId === worm.id} 
              />
            ))}
          </div>
        )
      ) : tab === "equipment" ? (
        equipments.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            На ринку екіпірування поки що порожньо!
          </div>
        ) : (
          <div className="grid">
            {paginatedItems.map(equip => (
              <div key={equip.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)' }}>🛠️ {equip.name}</h3>
                <p>Бонус: <b>+{equip.bonusRate} Dirt/хв</b></p>
                <p className="text-gradient" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{equip.price} Dirt</p>
                <button 
                  className="btn" 
                  onClick={() => handleBuyEquipment(equip.id)} 
                  disabled={buyingId === equip.id}
                >
                  {buyingId === equip.id ? 'Купуємо...' : 'Купити Екіпірування'}
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        p2pWorms.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Гравці ще не виставили уживаних черв'яків. Ви можете виставити своїх в Інвентарі!
          </div>
        ) : (
          <div className="grid">
            {paginatedItems.map(worm => (
              <WormCard 
                key={worm.id} 
                worm={worm} 
                onAction={handleBuyWorm} 
                actionText={`Купити у ${worm.owner?.username || 'Гравця'}`} 
                isActionLoading={buyingId === worm.id} 
              />
            ))}
          </div>
        )
      )}

      {/* Пагінація */}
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
    </div>
  );
}
