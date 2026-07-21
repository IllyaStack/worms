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
    equipment?: { name: string; bonusRate: number } | null;
    owner?: { id: string; username: string } | null;
  };
  onAction?: (wormId: string) => void;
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

export default function WormCard({ worm, onAction, actionText, isActionLoading }: WormCardProps) {
  const avatarColor = '#' + worm.id.slice(0, 6);
  const level = worm.level || 1;
  const xp = worm.xp || 0;
  const maxXp = level * 100;
  const xpPercent = Math.min(100, Math.floor((xp / maxXp) * 100));
  const isCharlie = worm.rarity === "CHARLIE_KIRKA" || worm.name.includes("Чарлі");

  return (
    <div className="glass-panel worm-card" data-rarity={worm.rarity}>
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
          <span style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.06)', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
            Lv. {level}
          </span>
        </div>
      </div>

      <div style={{ margin: '0.5rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
          <span>Досвід (XP):</span>
          <span>{xp} / {maxXp} XP</span>
        </div>
        <div style={{ width: '100%', height: '6px', background: 'rgba(0,0,0,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{ width: `${xpPercent}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.4s ease' }} />
        </div>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>Рідкісність:</span>
          <span style={{ fontWeight: 'bold', color: RarityColors[worm.rarity] }}>{RarityLabels[worm.rarity]}</span>
        </div>
        
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>Продуктивність:</span>
          <span style={{ fontWeight: 'bold', color: isCharlie ? 'var(--rarity-boss)' : 'inherit' }}>
            {isCharlie ? '0 Dirt/хв (Не працює, просто є! 💤)' : `${worm.hashRate} Dirt/хв`}
          </span>
        </div>

        {worm.equipment && (
          <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(0,0,0,0.05)', padding: '4px 8px', borderRadius: '4px' }}>
            <span style={{ color: 'var(--text-muted)' }}>Екіпіровка:</span>
            <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{worm.equipment.name} (+{worm.equipment.bonusRate})</span>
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
          style={{ marginTop: 'auto' }}
        >
          {isActionLoading ? 'Завантаження...' : actionText}
        </button>
      )}
    </div>
  );
}
