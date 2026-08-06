"use client";

import { useEffect, useState } from "react";
import WormCard from "@/components/WormCard";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Inventory() {
  const [worms, setWorms] = useState<any[]>([]);
  const [equipments, setEquipments] = useState<any[]>([]);
  const [stateBudget, setStateBudget] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEquip, setSelectedEquip] = useState<any | null>(null);
  const [sellingWorm, setSellingWorm] = useState<any | null>(null);
  const [sellPrice, setSellPrice] = useState<number>(300);
  const [equipSearch, setEquipSearch] = useState<string>("");
  
  const [foodPrice, setFoodPrice] = useState(5);
  const [hasFoodSubsidy, setHasFoodSubsidy] = useState(false);

  const [filterBy, setFilterBy] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("HASH_DESC");
  
  // Пагінація черв'яків
  const [currentPage, setCurrentPage] = useState(1);
  const wormsPerPage = 6;

  const [facilities, setFacilities] = useState<any[]>([]);
  const { data: session, status } = useSession();
  const router = useRouter();

  const fetchData = async () => {
    try {
      const [wRes, eRes, bRes] = await Promise.all([
        fetch("/api/worms/my"),
        fetch("/api/equipment/my"),
        fetch("/api/government")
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
      if (bRes.ok) {
        const govData = await bRes.json();
        setStateBudget(govData.stateBudget);
        if (govData.stateFacilities) setFacilities(govData.stateFacilities);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssignFacility = async (wormId: string, facilityId: string | null) => {
    try {
      const res = await fetch('/api/worms/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: "ASSIGN_FACILITY", wormId, facilityId })
      });
      const data = await res.json();
      if (res.ok) {
        fetchData();
      } else {
        alert("⚠️ " + data.message);
      }
    } catch (e) {
      alert("Помилка при призначенні роботи");
    }
  };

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

  const handleWageChange = async (wormId: string, wagePercent: number) => {
    try {
      setWorms(prev => prev.map(w => w.id === wormId ? { ...w, wagePercent } : w));
      await fetch('/api/worms/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wormId, wagePercent })
      });
    } catch (e) {}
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

  const handleKillWorm = async (wormId: string) => {
    try {
      const res = await fetch('/api/worms/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wormId, action: "KILL" })
      });
      const data = await res.json();
      alert(data.message);
      if (res.ok) fetchData();
    } catch (e) {
      alert("Не вдалося вбити черв'яка");
    }
  };

  const handleAutoAssign = async () => {
    try {
      const res = await fetch('/api/worms/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: "AUTO_ASSIGN" })
      });
      const data = await res.json();
      alert(data.message);
      if (res.ok) fetchData();
    } catch (e) {
      alert("Помилка автоматичного працевлаштування");
    }
  };

  const handleAutoWage = async () => {
    try {
      const res = await fetch('/api/worms/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: "AUTO_WAGE" })
      });
      const data = await res.json();
      alert(data.message);
      if (res.ok) fetchData();
    } catch (e) {
      alert("Помилка автоматичної настройки зарплат");
    }
  };

  if (status === "loading" || loading) {
    return <div style={{ textAlign: 'center', marginTop: '3rem' }}>Завантаження інвентаря...</div>;
  }

  let grossEmployedRate = 0;
  let totalWormWagesPerMin = 0;
  let totalStateTaxPerMin = 0;
  let netPlayerEarningsPerMin = 0;

  worms.forEach((w) => {
    if (w.facilityId) {
      const equipBonus = w.equipment ? w.equipment.bonusRate : 0;
      const gross = w.hashRate + equipBonus;
      const wagePct = w.wagePercent ?? 20.0;
      const wage = gross * (wagePct / 100);
      const tax = (gross - wage) * ((stateBudget?.dirtMiningTax ?? 2.0) / 100);
      const net = Math.max(0, gross - wage - tax);

      grossEmployedRate += gross;
      totalWormWagesPerMin += wage;
      totalStateTaxPerMin += tax;
      netPlayerEarningsPerMin += net;
    }
  });

  const potentialHashRate = worms.reduce((acc, w) => {
    const equipBonus = w.equipment ? w.equipment.bonusRate : 0;
    return acc + w.hashRate + equipBonus;
  }, 0);

  const miningTaxRate = stateBudget?.dirtMiningTax ?? 2.0;
  const p2pTaxRate = stateBudget?.p2pTradeTax ?? 1.5;
  const forexTaxRate = stateBudget?.forexTax ?? 3.0;
  const estimatedMiningTaxPerMin = totalStateTaxPerMin.toFixed(2);

  // Фільтрація та Сортування
  let processedWorms = [...worms];

  if (filterBy === "EMPLOYED") processedWorms = processedWorms.filter(w => w.facilityId);
  else if (filterBy === "UNEMPLOYED") processedWorms = processedWorms.filter(w => !w.facilityId);

  const rarityValue: Record<string, number> = { COMMON: 1, RARE: 2, EPIC: 3, LEGENDARY: 4, BOSS: 5, ANICHKIN: 6, CHARLIE_KIRKA: 7 };

  processedWorms.sort((a, b) => {
    switch (sortBy) {
      case "HASH_DESC": return b.hashRate - a.hashRate;
      case "WALLET_DESC": return (b.dirtWallet || 0) - (a.dirtWallet || 0);
      case "WALLET_ASC": return (a.dirtWallet || 0) - (b.dirtWallet || 0);
      case "PROFIT_DESC":
        const aProfit = (a.hashRate * ((a.wagePercent || 20) / 100));
        const bProfit = (b.hashRate * ((b.wagePercent || 20) / 100));
        return bProfit - aProfit;
      case "RARITY": return (rarityValue[b.rarity] || 0) - (rarityValue[a.rarity] || 0);
      default: return 0;
    }
  });

  const totalPages = Math.ceil(processedWorms.length / wormsPerPage) || 1;
  const paginatedWorms = processedWorms.slice((currentPage - 1) * wormsPerPage, currentPage * wormsPerPage);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: "wrap", gap: "1rem" }}>
        <h1 style={{ color: 'var(--primary)', margin: 0 }}>Мій Інвентар</h1>
        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleAutoAssign} style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
            💼 Авто-влаштування на роботу
          </button>
          <button className="btn btn-secondary" onClick={handleAutoWage} style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
            💵 Авто-налаштування зарплат
          </button>
          <div className="glass-panel" style={{ padding: '10px 20px', borderRadius: '10px' }}>
            Чистий виробіток: <strong className="text-gradient">{netPlayerEarningsPerMin.toFixed(1)} Dirt/хв</strong> <span style={{ fontSize: "0.8rem", color: "#64748b" }}>(Потенціал: {potentialHashRate.toFixed(1)})</span>
          </div>
        </div>
      </div>

      {/* 📊 ФІНАНСОВИЙ РОЗПОДІЛ ПРИБУТКІВ ІЗ ЗАРПЛАТАМИ ТА ПОДАТКАМИ */}
      <div className="glass-panel" style={{ padding: "1.2rem 1.5rem", borderRadius: "14px", marginBottom: "2rem", borderLeft: "4px solid #0070ff", background: "#ffffff", border: "1px solid #cbd5e1" }}>
        <h3 style={{ margin: "0 0 0.8rem", color: "#0070ff", fontSize: "1.1rem", fontWeight: "900" }}>
          📊 Фінансовий Баланс Працевлаштованих Черв'яків
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
          <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Валовий Виробіток</div>
            <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#000" }}>{grossEmployedRate.toFixed(1)} Dirt/хв</div>
          </div>

          <div style={{ background: "#fff7ed", padding: "10px 14px", borderRadius: "10px", border: "1px solid #ffedd5" }}>
            <div style={{ fontSize: "0.78rem", color: "#c2410c", fontWeight: "bold" }}>💰 Зарплати Черв'яків</div>
            <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#ea580c" }}>-{totalWormWagesPerMin.toFixed(1)} Dirt/хв</div>
          </div>

          <div style={{ background: "#f0fdf4", padding: "10px 14px", borderRadius: "10px", border: "1px solid #dcfce7" }}>
            <div style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: "bold" }}>🏛️ Податок у Казну ({(stateBudget?.dirtMiningTax ?? 2.0)}%)</div>
            <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#16a34a" }}>-{totalStateTaxPerMin.toFixed(1)} Dirt/хв</div>
          </div>

          <div style={{ background: "#eff6ff", padding: "10px 14px", borderRadius: "10px", border: "2px solid #0070ff" }}>
            <div style={{ fontSize: "0.78rem", color: "#1e40af", fontWeight: "bold" }}>💚 Чистий Прибуток Гравця</div>
            <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#0070ff" }}>={netPlayerEarningsPerMin.toFixed(1)} Dirt/хв</div>
          </div>
        </div>
      </div>

      {/* 💸 ІНФОРМАЦІЙНИЙ БЛОК ПОДАТКІВ ТА ЗБОРІВ */}
      <div className="glass-panel" style={{ padding: "1.2rem 1.5rem", borderRadius: "14px", marginBottom: "2rem", borderLeft: "4px solid #047857", background: "#f0fdf4" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.6rem" }}>
          <span style={{ fontSize: "1.3rem" }}>💸</span>
          <h3 style={{ margin: 0, color: "#047857", fontSize: "1.1rem", fontWeight: "900" }}>
            ДЕРЖАВНІ ПОДАТКИ ТА ТАРИФИ МАРКЕТУ
          </h3>
        </div>

        <p style={{ margin: "0 0 0.8rem", fontSize: "0.85rem", color: "#334155", lineHeight: "1.5" }}>
          Усі виплати автоматично зараховуються у <b>Головну Казну Країни ({Math.round(stateBudget?.treasury || 100000).toLocaleString()} Dirt)</b> для фінансування субсидій майнерам та оборони секторів.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.8rem" }}>
          <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Податок видобутку Dirt</div>
            <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#047857" }}>
              {miningTaxRate}% ({estimatedMiningTaxPerMin} Dirt/хв)
            </div>
          </div>

          <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>🤝 P2P Торгове Мито</div>
            <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#0369a1" }}>
              {p2pTaxRate}% з продажу черв'яка
            </div>
          </div>

          <div style={{ background: "#ffffff", padding: "10px 14px", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "bold" }}>🌍 FOREX Валютне Мито</div>
            <div style={{ fontSize: "1.1rem", fontWeight: "900", color: "#6b21a8" }}>
              {forexTaxRate}% з обміну USD/EUR
            </div>
          </div>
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
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          padding: '1rem'
        }}>
          <div className="glass-panel" style={{
            padding: '1.8rem', maxWidth: '500px', width: '100%', maxHeight: '85vh',
            display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '16px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <h3 style={{ margin: 0, color: '#000', fontWeight: '900' }}>🗡️ Екіпірування: {selectedEquip.name}</h3>
              <span style={{ fontSize: '0.82rem', background: '#dcfce7', color: '#15803d', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                +{selectedEquip.bonusRate} Dirt/хв
              </span>
            </div>

            <p style={{ margin: '0 0 0.8rem', color: '#64748b', fontSize: '0.85rem' }}>
              Оберіть черв'яка для встановлення даного предмета:
            </p>

            {/* Пошуковий рядок для черв'яків */}
            {worms.length > 4 && (
              <input
                type="text"
                placeholder="🔍 Пошук черв'яка за ім'ям..."
                value={equipSearch}
                onChange={(e) => setEquipSearch(e.target.value)}
                style={{
                  padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1',
                  marginBottom: '0.8rem', fontSize: '0.85rem'
                }}
              />
            )}

            {/* Список черв'яків зі скролом */}
            <div style={{
              display: 'flex', flexDirection: 'column', gap: '0.6rem',
              overflowY: 'auto', maxHeight: '350px', paddingRight: '4px', margin: '0.4rem 0 1.2rem',
              flex: 1
            }}>
              {worms
                .filter(w => !equipSearch || w.name.toLowerCase().includes(equipSearch.toLowerCase()))
                .map(w => {
                  const isCurrent = selectedEquip.wormId === w.id || selectedEquip.worm?.id === w.id;
                  return (
                    <div
                      key={w.id}
                      style={{
                        padding: '10px 14px', borderRadius: '10px',
                        background: isCurrent ? '#dbeafe' : '#f8fafc',
                        border: isCurrent ? '1.5px solid #3b82f6' : '1px solid #e2e8f0',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 'bold', color: '#000', fontSize: '0.9rem' }}>
                          {w.name} {isCurrent && <span style={{ fontSize: '0.75rem', color: '#1d4ed8' }}>(Поточно)</span>}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          Початковий виробіток: <b>{w.hashRate} Dirt/хв</b>
                        </div>
                      </div>
                      <button
                        className="btn btn-secondary"
                        style={{
                          fontSize: '0.8rem', padding: '6px 12px',
                          background: isCurrent ? '#2563eb' : '#000',
                          color: '#fff'
                        }}
                        onClick={() => {
                          handleEquip(selectedEquip.id, w.id);
                          setEquipSearch("");
                        }}
                      >
                        {isCurrent ? "Вже одягнуто" : "Одягти"}
                      </button>
                    </div>
                  );
                })}
            </div>

            {/* Кнопки Дій */}
            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
              {(selectedEquip.wormId || selectedEquip.worm) ? (
                <button
                  className="btn"
                  style={{ background: '#ef4444', color: '#fff', fontSize: '0.85rem' }}
                  onClick={() => {
                    handleEquip(selectedEquip.id, null);
                    setEquipSearch("");
                  }}
                >
                  ❌ Зняти з черв'яка
                </button>
              ) : <div />}

              <button
                className="btn btn-secondary"
                style={{ fontSize: '0.85rem' }}
                onClick={() => {
                  setSelectedEquip(null);
                  setEquipSearch("");
                }}
              >
                Закрити
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Секція Черв'яків */}
      <h2 style={{ color: 'var(--text-main)', marginBottom: '1rem' }}>Мої Черв'яки ({worms.length})</h2>

      {worms.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', marginBottom: '3rem' }}>
          У вас ще немає черв'яків. Перейдіть на <a href="/marketplace" style={{ color: 'var(--primary)' }}>Маркетплейс</a> щоб придбати першого!
        </div>
      ) : (
        <>
          {/* Панель Фільтрів */}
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
                <option value="PROFIT_DESC">Найбільша Зарплата</option>
                <option value="WALLET_DESC">Найбагатші (За Гаманцем)</option>
                <option value="WALLET_ASC">Найбідніші (За Гаманцем)</option>
                <option value="RARITY">Найрідкісніші</option>
              </select>
            </div>
          </div>

          <div className="grid" style={{ marginBottom: '1.5rem' }}>
            {paginatedWorms.map((worm) => (
              <WormCard
                key={worm.id}
                worm={worm}
                facilities={facilities}
                onAction={() => handleToggleSell(worm)}
                onWageChange={handleWageChange}
                onAssignFacility={handleAssignFacility}
                onKill={handleKillWorm}
                actionText={worm.isForSale ? "Зняти з продажу" : "Продати на P2P"}
                foodPrice={foodPrice}
                hasFoodSubsidy={hasFoodSubsidy}
              />
            ))}
          </div>

          {/* Елементи пагінації */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '3rem' }}>
              <button
                className="btn btn-secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              >
                ← Назад
              </button>
              <span style={{ display: 'flex', alignItems: 'center', padding: '0 1rem', fontWeight: 'bold' }}>
                Сторінка {currentPage} з {totalPages}
              </span>
              <button
                className="btn btn-secondary"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              >
                Вперед →
              </button>
            </div>
          )}
        </>
      )}

      {/* Секція Екіпірування */}
      <h2 style={{ color: 'var(--text-main)', marginBottom: '1rem' }}>Моє Екіпірування ({equipments.length})</h2>

      {equipments.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          У вас немає запасного екіпірування. Купуйте його на Маркетплейсі!
        </div>
      ) : (
        <div className="grid">
          {equipments.map((eq) => (
            <div key={eq.id} className="glass-panel" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--primary)' }}>{eq.name}</strong>
                <span style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                  +{eq.bonusRate} Dirt/хв
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                {eq.worm ? `Одягнуто на: ${eq.worm.name}` : "Не одягнуто (у базі)"}
              </p>
              <button
                className="btn btn-secondary"
                style={{ marginTop: '0.5rem', width: '100%', fontSize: '0.85rem' }}
                onClick={() => setSelectedEquip(eq)}
              >
                {eq.worm ? "Змінити/Зняти" : "Одягти на черв'яка"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
