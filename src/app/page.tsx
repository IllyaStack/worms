import Link from "next/link";

export default function Home() {
  return (
    <div style={{ textAlign: 'center', marginTop: '5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
      <h1 style={{ fontSize: '4rem', fontWeight: 900, letterSpacing: '-1px' }}>
        Збудуй свою імперію <br />
        <span className="text-gradient">Крипто-Черв'яків</span>
      </h1>
      
      <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', maxWidth: '600px', lineHeight: 1.6 }}>
        Купуй черв'яків, збільшуй свій пасивний дохід і стань першим гравцем, який зможе придбати легендарного боса — Володимира Попова.
      </p>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <Link href="/marketplace" className="btn" style={{ padding: '15px 30px', fontSize: '1.1rem' }}>
          До Ринку
        </Link>
        <Link href="/login" className="btn btn-secondary" style={{ padding: '15px 30px', fontSize: '1.1rem' }}>
          Створити акаунт
        </Link>
      </div>

      <div className="glass-panel" style={{ marginTop: '4rem', padding: '2rem', maxWidth: '800px', textAlign: 'left' }}>
        <h2 style={{ marginBottom: '1rem', color: 'var(--primary)' }}>Як це працює?</h2>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '1.1rem' }}>
          <li>🐛 <strong style={{ color: '#fff' }}>Купуй черв'яків:</strong> На ринку з'являються різні черв'яки з унікальною продуктивністю.</li>
          <li>💰 <strong style={{ color: '#fff' }}>Заробляй:</strong> Кожен черв'як у твоєму інвентарі генерує Dirt щохвилини.</li>
          <li>👑 <strong style={{ color: '#fff' }}>Переможи:</strong> Збери достатньо Dirt, щоб купити Боса і виграти гру!</li>
        </ul>
      </div>
    </div>
  );
}
