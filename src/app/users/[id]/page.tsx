"use client";

import { useEffect, useState, use } from "react";
import WormLoader from "@/components/WormLoader";

export default function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch(`/api/users/${id}`);
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
        } else {
          setError("Користувача не знайдено");
        }
      } catch (e) {
        setError("Помилка завантаження профілю");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [id]);

  if (loading) return <WormLoader text="Завантаження профілю гравця..." />;
  if (error || !profile) {
    return (
      <div className="container" style={{ textAlign: "center", padding: "3rem" }}>
        <h2 style={{ color: "#ef4444" }}>⚠️ {error || "Помилка"}</h2>
      </div>
    );
  }

  const u = profile.user;
  const s = profile.stats;
  const worms: any[] = profile.worms || [];

  return (
    <div className="container" style={{ width: "100%", maxWidth: "1050px", margin: "0 auto", padding: "1rem" }}>
      {/* 👑 Шапка Профілю */}
      <div className="glass-panel" style={{ padding: "2rem", background: "#ffffff", border: "2px solid #0070ff", borderRadius: "20px", marginBottom: "1.8rem" }}>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            width: "90px", height: "90px", borderRadius: "50%", background: "#f0f9ff",
            border: "3px solid #0070ff", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "3rem", fontWeight: "900", boxShadow: "0 0 20px rgba(0,112,255,0.2)"
          }}>
            🪱
          </div>

          <div style={{ flex: 1, minWidth: "260px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h1 style={{ margin: 0, color: "#000000", fontWeight: "900", fontSize: "1.9rem" }}>{u.username}</h1>
              {u.coalition && (
                <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "4px 12px", borderRadius: "10px", fontSize: "0.85rem", fontWeight: "900" }}>
                  🏰 {u.coalition.name} ({u.coalitionRole === "LEADER" ? "👑 Лідер" : "🛡️ Учасник"})
                </span>
              )}
              {u.isBanned ? (
                <span style={{ background: "#ffe4e6", color: "#be123c", padding: "4px 12px", borderRadius: "10px", fontSize: "0.85rem", fontWeight: "900" }}>
                  🚫 ШТРАФОВАНИЙ ЦБ (Банкрот / Заблокований)
                </span>
              ) : (
                <span style={{ background: "#dcfce7", color: "#15803d", padding: "4px 12px", borderRadius: "10px", fontSize: "0.85rem", fontWeight: "900" }}>
                  🟢 Активний Громадянин
                </span>
              )}
            </div>

            <p style={{ margin: "8px 0 0", color: "#475569", fontSize: "0.95rem", fontWeight: "600" }}>
              📊 **Кредитний Скоринг:** <span style={{ color: "#0070ff", fontWeight: "900" }}>{u.creditScore}</span> ({u.creditRatingCategory})
            </p>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "0.85rem" }}>
              🕒 {u.lastLoginAt ? `Був(ла) у мережі: ${new Date(u.lastLoginAt).toLocaleString("uk-UA")}` : "Давно не заходив(ла)"}
            </p>
          </div>
        </div>

        {/* 💰 ФІНАНСОВИЙ СТАН */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1rem", marginTop: "1.5rem" }}>
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💵 Баланс Dirt</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#000000" }}>{u.balance.toLocaleString()} Dirt</div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>💵 Валютні Резерви</div>
            <div style={{ fontSize: "1rem", fontWeight: "900", color: "#047857" }}>
              ${u.usdBalance.toLocaleString()} USD | €{u.eurBalance.toLocaleString()} EUR
            </div>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "14px", border: "1px solid #cbd5e1" }}>
            <div style={{ fontSize: "0.8rem", color: "#64748b", fontWeight: "bold" }}>⛏️ Прогнозований Прибуток</div>
            <div style={{ fontSize: "1.4rem", fontWeight: "900", color: "#047857" }}>+{s.financials.estimatedMiningProfit} Dirt / хв</div>
          </div>
        </div>
      </div>

      {/* 📊 ОСНОВНА СТАТИСТИКА */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.5rem", marginBottom: "1.8rem" }}>
        
        {/* 🗺️ 1. Захоплені Землі */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>🗺️ Захоплені Землі ({s.capturedSectorsCount})</h3>
          {s.capturedSectors.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Немає контрольованих секторів.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {s.capturedSectors.map((sec: any) => (
                <div key={sec.id} style={{ background: "#f1f5f9", padding: "8px 12px", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b style={{ color: "#000", fontSize: "0.9rem" }}>[{sec.code}] {sec.name}</b>
                  <span style={{ fontSize: "0.78rem", background: "#dcfce7", color: "#15803d", padding: "2px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                    +{sec.miningBonusPct}% Dirt
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ⚔️ 2. Армія та Військова Сила */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>⚔️ Бойова Армія ({s.army.totalWorms} черв'яків)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
            <div style={{ background: "#fee2e2", padding: "8px 12px", borderRadius: "8px" }}>
              <div style={{ fontSize: "0.75rem", color: "#991b1b", fontWeight: "bold" }}>⚔️ Атака (ATK)</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#991b1b" }}>{s.army.totalAtk}</div>
            </div>
            <div style={{ background: "#dbeafe", padding: "8px 12px", borderRadius: "8px" }}>
              <div style={{ fontSize: "0.75rem", color: "#1e40af", fontWeight: "bold" }}>🛡️ Захист (DEF)</div>
              <div style={{ fontSize: "1.2rem", fontWeight: "900", color: "#1e40af" }}>{s.army.totalDef}</div>
            </div>
          </div>
          <div style={{ fontSize: "0.85rem", color: "#475569", fontWeight: "bold" }}>
            🏢 Працевлаштовано: {s.army.employedWormsCount || 0} / {s.army.totalWorms} черв'яків | 🏃 Швидкість: {s.army.totalSpeed} | ❤️ Здоров'я: {s.army.avgHp}%
          </div>
        </div>

        {/* 📜 3. Фінансові Інструменти (Облігації & Кредити) */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>📊 Облігації, Кредити & Трейд</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
              <span>📜 Куплені Державні Облігації:</span>
              <b style={{ color: "#000" }}>{s.financials.bondsCount} шт. ({s.financials.bondsAmount.toLocaleString()} Dirt)</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
              <span>🏛️ Активні Банківські Кредити:</span>
              <b style={{ color: s.financials.loansCount > 0 ? "#be123c" : "#000" }}>
                {s.financials.loansCount} шт. ({s.financials.loansAmount.toLocaleString()} Dirt)
              </b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
              <span>🤝 Угоди на Біржі / P2P:</span>
              <b style={{ color: "#000" }}>{s.financials.tradesCount} угод</b>
            </div>
          </div>
        </div>

        {/* 🗳️ 4. Голосування та Урядовий Вплив */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>🏛️ Політична Активність</h3>
          {s.voting.lastPresidentVote ? (
            <p style={{ fontSize: "0.85rem", color: "#334155", fontWeight: "600", margin: "0 0 6px" }}>
              🗳️ **Останній вибір Президента:** {s.voting.lastPresidentVote.candidateName} ({s.voting.lastPresidentVote.doctrineTitle})
            </p>
          ) : (
            <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "0 0 6px" }}>Не голосував на останніх виборах.</p>
          )}
          <p style={{ fontSize: "0.85rem", color: "#334155", fontWeight: "600", margin: 0 }}>
            📜 **Участь у голосуваннях за декрети:** {s.voting.totalDecreeVotesCount} разів
          </p>
        </div>

        {/* 🏦 5. Власні Банки */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>🏦 Засновані Банки ({s.ownership.banks.length})</h3>
          {s.ownership.banks.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Банків не заснував.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {s.ownership.banks.map((b: any) => (
                <div key={b.id} style={{ background: "#f8fafc", padding: "8px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "0.85rem", color: "#000" }}>
                    <span>🏦 {b.name}</span>
                    <span style={{ color: b.isActive ? "#15803d" : "#be123c" }}>
                      {b.isActive ? "🟢 ДІЮЧИЙ" : b.isClosedByCB ? "🔴 ЗАКРИТО ЦБ" : "💀 БАНКРУТ"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                    Резерви: {b.reserve.toLocaleString()} Dirt | Ставка: {b.interestRate}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 📰 6. Власні Газети */}
        <div className="glass-panel" style={{ padding: "1.5rem", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "16px" }}>
          <h3 style={{ margin: "0 0 0.8rem", color: "#000000", fontWeight: "900" }}>📰 Власні Видавництва ({s.ownership.newspapers.length})</h3>
          {s.ownership.newspapers.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "#64748b" }}>Видавництв не відкривав.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {s.ownership.newspapers.map((np: any) => (
                <div key={np.id} style={{ background: "#f8fafc", padding: "8px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "0.85rem", color: "#000" }}>
                    <span>📰 {np.name}</span>
                    <span style={{ color: np.isClosed ? "#be123c" : "#15803d" }}>
                      {np.isClosed ? "🔴 ЗАКРИТО" : "🟢 ДІЮЧЕ"}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                    Опубліковано статей: {np.articlesCount}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* 🪱 СПИСОК ЧЕРВ'ЯКІВ ГРАВЦЯ */}
      <h2 style={{ color: "#000000", fontWeight: "900", margin: "1.5rem 0 1rem" }}>🪱 Черв'яки Гравця ({worms.length})</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1rem" }}>
        {worms.map((w: any) => (
          <div key={w.id} className="glass-panel" style={{ padding: "12px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "12px" }}>
            <b style={{ color: "#000", fontSize: "0.95rem" }}>{w.name}</b>
            <div style={{ fontSize: "0.78rem", color: "#0369a1", fontWeight: "bold", marginTop: "2px" }}>
              {w.rarity} | {w.role} | Lvl {w.level}
            </div>
            <div style={{ fontSize: "0.82rem", color: "#475569", marginTop: "6px" }}>
              ⛏️ {w.hashRate} Dirt/хв | ⚔️ ATK {w.atk} | 🛡️ DEF {w.def}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
