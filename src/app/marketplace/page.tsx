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
  
  const [foodPrice, setFoodPrice] = useState(5);
  const [hasFoodSubsidy, setHasFoodSubsidy] = useState(false);

  const [filterBy, setFilterBy] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("HASH_DESC");
  
  // Пагінація
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const { data: session } = useSession();
  const router = useRouter();

  const fetchData = async () => {
    try {
      const [wRes, eRes, pRes] = await Promise.all([
        fetch("/api/worms/market"),
        fetch("/api/equipment"),
        fetch("/api/worms/p2p")
      ]);

      if (wRes.ok) {
        const data = await wRes.json();
        if (Array.isArray(data)) {
          setWorms(data);
        } else {
          setWorms(data.worms || []);
          setFoodPrice(data.foodPrice || 5);
          setHasFoodSubsidy(data.hasFoodSubsidy || false);
        }
      }
      if (eRes.ok) setEquipments(await eRes.json());
      if (pRes.ok) {
        const data = await pRes.json();
        if (Array.isArray(data)) {
          setP2pWorms(data);
        } else {
          setP2pWorms(data.worms || []);
          setFoodPrice(data.foodPrice || 5);
          setHasFoodSubsidy(data.hasFoodSubsidy || false);
        }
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

  let currentItemsList = [...(tab === "worms" ? worms : tab === "equipment" ? equipments : p2pWorms)];

  if (tab !== "equipment") {
    if (filterBy === "EMPLOYED") currentItemsList = currentItemsList.filter(w => w.facilityId);
    else if (filterBy === "UNEMPLOYED") currentItemsList = currentItemsList.filter(w => !w.facilityId);

    const rarityValue: Record<string, number> = { COMMON: 1, RARE: 2, EPIC: 3, LEGENDARY: 4, BOSS: 5, ANICHKIN: 6, CHARLIE_KIRKA: 7 };

    currentItemsList.sort((a, b) => {
      switch (sortBy) {
        case "HASH_DESC": return (b.hashRate || 0) - (a.hashRate || 0);
        case "PRICE_DESC": return (b.price || 0) - (a.price || 0);
        case "PRICE_ASC": return (a.price || 0) - (b.price || 0);
        case "RARITY": return (rarityValue[b.rarity] || 0) - (rarityValue[a.rarity] || 0);
        default: return 0;
      }
    });
  }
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

        {/* Переключатель вкладок із підрахунком лотів у дужках */}
        <div style={{ display: 'flex', gap: '0.8rem', overflowX: 'auto' }}>
          <button 
            className={`btn ${tab === 'worms' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('worms')}
          >
            🐛 Системні Черв'яки ({worms.length})
          </button>
          <button 
            className={`btn ${tab === 'equipment' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('equipment')}
          >
            🛠️ Екіпірування ({equipments.length})
          </button>
          <button 
            className={`btn ${tab === 'p2p' ? '' : 'btn-secondary'}`}
            onClick={() => setTab('p2p')}
          >
            🏷️ Вживані від Гравців (P2P) ({p2pWorms.length})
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
          <>
            <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#64748b', marginRight: '8px' }}>Сортувати за:</label>
                <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #94a3b8' }}>
                  <option value="HASH_DESC">Найпродуктивніші (HashRate)</option>
                  <option value="PRICE_DESC">Найдорожчі (За ціною)</option>
                  <option value="PRICE_ASC">Найдешевші (За ціною)</option>
                  <option value="RARITY">Найрідкісніші</option>
                </select>
              </div>
            </div>
            <div className="grid">
              {paginatedItems.map(worm => (
                <WormCard 
                  key={worm.id} 
                  worm={worm} 
                  onAction={handleBuyWorm} 
                  actionText="Купити" 
                  isActionLoading={buyingId === worm.id} 
                  foodPrice={foodPrice}
                  hasFoodSubsidy={hasFoodSubsidy}
                />
              ))}
            </div>
          </>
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
          <>
            <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#64748b', marginRight: '8px' }}>Статус:</label>
                <select value={filterBy} onChange={(e) => { setFilterBy(e.target.value); setCurrentPage(1); }} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #94a3b8' }}>
                  <option value="ALL">Всі</option>
                  <option value="EMPLOYED">Тільки Працевлаштовані</option>
                  <option value="UNEMPLOYED">Безробітні</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#64748b', marginRight: '8px' }}>Сортувати за:</label>
                <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setCurrentPage(1); }} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #94a3b8' }}>
                  <option value="HASH_DESC">Найпродуктивніші (HashRate)</option>
                  <option value="PRICE_DESC">Найдорожчі (За ціною)</option>
                  <option value="PRICE_ASC">Найдешевші (За ціною)</option>
                  <option value="RARITY">Найрідкісніші</option>
                </select>
              </div>
            </div>
            <div className="grid">
              {paginatedItems.map(worm => (
                <WormCard 
                  key={worm.id} 
                  worm={worm} 
                  onAction={handleBuyWorm} 
                  actionText={`Купити у ${worm.owner?.username || 'Гравця'}`} 
                  isActionLoading={buyingId === worm.id} 
                  foodPrice={foodPrice}
                  hasFoodSubsidy={hasFoodSubsidy}
                />
              ))}
            </div>
          </>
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
