"use client";

export type Rarity = "COMMON" | "RARE" | "EPIC" | "LEGENDARY" | "BOSS" | "ANICHKIN" | "CHARLIE_KIRKA";

interface WormCardProps {
  worm: {
    id: string;
    name: string;
    imageUrl?: string | null;
    rarity: Rarity;
    hashRate: number;
    price: number | null;
    isForSale: boolean;
    xp?: number;
    level?: number;
    role?: string;
    atk?: number;
    def?: number;
    speed?: number;
    hp?: number;
    maxHp?: number;
    wagePercent?: number;
    dirtWallet?: number;
    hunger?: number;
    satisfaction?: number;
    equipment?: { name: string; bonusRate: number } | null;
    owner?: { id: string; username: string } | null;
  };
  onAction?: (wormId: string) => void;
  onWageChange?: (wormId: string, newWagePercent: number) => void;
  actionText?: string;
  isActionLoading?: boolean;
}

const RarityColors: Record<Rarity, string> = {
  COMMON: "var(--rarity-common)",
  RARE: "var(--rarity-rare)",
  EPIC: "var(--rarity-epic)",
  LEGENDARY: "var(--rarity-legendary)",
  BOSS: "var(--rarity-boss)",
  ANICHKIN: "var(--rarity-anichkin)",
  CHARLIE_KIRKA: "#ff9900",
};

const RarityLabels: Record<Rarity, string> = {
  COMMON: "Звичайний",
  RARE: "Рідкісний",
  EPIC: "Епічний",
  LEGENDARY: "Легендарний",
  BOSS: "БОС",
  ANICHKIN: "Анічкін",
  CHARLIE_KIRKA: "Чарлі Кирка ⛏️",
};

export default function WormCard({ worm, onAction, onWageChange, actionText, isActionLoading }: WormCardProps) {
  const avatarColor = '#' + worm.id.slice(0, 6);
  const level = worm.level || 1;
  const xp = worm.xp || 0;
  const maxXp = level * 100;
  const xpPercent = Math.min(100, Math.floor((xp / maxXp) * 100));
  const isCharlie = worm.rarity === "CHARLIE_KIRKA" || worm.name.includes("Чарлі");

  const hp = worm.hp ?? 100;
  const maxHp = worm.maxHp ?? 100;
  const hpPercent = Math.min(100, Math.max(0, Math.floor((hp / maxHp) * 100)));
  const isInjured = hp < 30;

  return (
    <div className="glass-panel worm-card" data-rarity={worm.rarity} style={{ border: isInjured ? "2px solid #ff0055" : undefined }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div 
          style={{ 
            width: '50px', 
            height: '50px', 
            borderRadius: '50%', 
            background: worm.imageUrl ? `url(${worm.imageUrl}) center/cover` : avatarColor,
            flexShrink: 0,
            border: `2px solid ${RarityColors[worm.rarity]}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px'
          }}
        >
          {isCharlie ? '⛏️' : !worm.imageUrl && '🐛'}
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.2rem', color: RarityColors[worm.rarity] }}>
            {worm.name}
          </h3>
          <div style={{ display: "flex", gap: "6px", alignItems: "center", marginTop: "2px" }}>
            <span style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
              Lv. {level}
            </span>
            {worm.role && (
              <span style={{ fontSize: '0.75rem', color: '#00d4ff', fontWeight: 'bold' }}>
                {worm.role}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Шкала Здоров'я (HP Bar) */}
      <div style={{ margin: '0.5rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '2px', fontWeight: 'bold' }}>
          <span style={{ color: isInjured ? '#ff0055' : '#00ffaa' }}>
            ❤️ HP: {hp} / {maxHp} {isInjured ? '[ПОРАНЕНИЙ - МЕДБАТ]' : ''}
          </span>
          <span style={{ color: '#aaa' }}>+5 HP/хв</span>
        </div>
        <div style={{ width: '100%', height: '7px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${hpPercent}%`, height: '100%', background: isInjured ? '#ff0055' : '#00ffaa', transition: 'width 0.4s ease' }} />
        </div>
      </div>

      {/* Шкала XP */}
      <div style={{ marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
          <span>Досвід (XP):</span>
          <span>{xp} / {maxXp} XP</span>
        </div>
        <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{ width: `${xpPercent}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.4s ease' }} />
        </div>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.88rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>Бойові стани:</span>
          <span style={{ fontWeight: 'bold', color: '#fff' }}>
            🗡️ {worm.atk ?? 0} ATK | 🛡️ {worm.def ?? 0} DEF
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>Продуктивність:</span>
          <span style={{ fontWeight: 'bold', color: isInjured ? '#ff0055' : isCharlie ? 'var(--rarity-boss)' : '#00ffaa' }}>
            {isInjured ? '0 Dirt/хв (У медбаті ⚠️)' : isCharlie ? '0 Dirt/хв (Не працює 💤)' : `${worm.hashRate} Dirt/хв`}
          </span>
        </div>

        {worm.equipment && (
          <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--text-muted)' }}>Екіпіровка:</span>
            <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{worm.equipment.name} (+{worm.equipment.bonusRate})</span>
          </div>
        )}

        {/* 🌾 Показники Громадянина: Задоволеність, Ситість, Зарплата */}
        {worm.wagePercent !== undefined && (
          <div style={{ background: '#f8fafc', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', color: '#334155' }}>
              <span>😊 Задоволеність: {Math.round(worm.satisfaction ?? 80)}%</span>
              <span>🍲 Ситість: {Math.round(worm.hunger ?? 100)}%</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginTop: '4px', fontWeight: 'bold', color: '#047857' }}>
              <span>👛 Гаманець: {Math.round(worm.dirtWallet ?? 50)} Dirt</span>
              <span>💰 Зарплата: {worm.wagePercent}%</span>
            </div>

            {onWageChange && (
              <div style={{ marginTop: '4px' }}>
                <input
                  type="range"
                  min="5"
                  max="75"
                  value={worm.wagePercent}
                  onChange={(e) => onWageChange(worm.id, Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            )}
          </div>
        )}
        
        {worm.owner && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Власник:</span>
            <span style={{ fontWeight: 'bold' }}>👤 {worm.owner.username}</span>
          </div>
        )}

        {worm.isForSale && worm.price !== null && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Ціна:</span>
            <span className="text-gradient" style={{ fontWeight: 'bold' }}>{worm.price} Dirt</span>
          </div>
        )}
      </div>

      {onAction && actionText && (
        <button 
          className="btn" 
          onClick={() => onAction(worm.id)} 
          disabled={isActionLoading}
          style={{ marginTop: '0.8rem' }}
        >
          {isActionLoading ? 'Завантаження...' : actionText}
        </button>
      )}
    </div>
  );
}
