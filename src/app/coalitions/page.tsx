"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function CoalitionsPage() {
  const [coalitions, setCoalitions] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [depositAmount, setDepositAmount] = useState(500);
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  const fetchCoalitions = async () => {
    try {
      const res = await fetch("/api/coalitions");
      if (res.ok) setCoalitions(await res.json());
    } catch (e) {}
  };

  useEffect(() => {
    fetchCoalitions();
    const interval = setInterval(fetchCoalitions, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCreate = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    setLoading(true);
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE", name, description })
      });
      const data = await res.json();
      if (res.ok) {
        alert("Коаліцію успішно створено!");
        setName("");
        setDescription("");
        fetchCoalitions();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка створення");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (coalitionId: string) => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "JOIN", coalitionId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchCoalitions();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка вступу");
    }
  };

  const handleDeposit = async () => {
    if (!session) return alert("Спочатку увійдіть у систему!");
    try {
      const res = await fetch("/api/coalitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DEPOSIT", depositAmount })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        fetchCoalitions();
      } else {
        alert("Помилка: " + data.message);
      }
    } catch (e) {
      alert("Помилка поповнення");
    }
  };

  return (
    <div className="container">
      <h2>🛡️ Коаліції та Альянси Гравців</h2>
      <p style={{ color: "var(--text-muted)" }}>Об'єднуйтеся з іншими гравцями, створюйте спільну казну та отримуйте пільгові кредити від Центрабанку!</p>

      {/* Створення Коаліції */}
      <div className="glass-panel" style={{ padding: "2rem", marginTop: "2rem" }}>
        <h3>Заснувати нову Коаліцію</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem", maxWidth: "500px" }}>
          <input
            type="text"
            placeholder="Назва коаліції (напр. 'Альянс Попова')"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Опис цілей коаліції"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button className="btn" onClick={handleCreate} disabled={loading}>
            {loading ? "Створення..." : "Створити Коаліцію"}
          </button>
        </div>
      </div>

      {/* Список Коаліцій */}
      <h3 style={{ marginTop: "2rem" }}>🏆 Рейтинг Коаліцій</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", marginTop: "1rem" }}>
        {coalitions.length === 0 ? (
          <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            Коаліцій ще не створено. Будьте першими!
          </div>
        ) : (
          coalitions.map((item, index) => (
            <div key={item.id} className="glass-panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, color: "var(--primary)" }}>
                    #{index + 1} {item.name}
                  </h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "4px" }}>{item.description || "Без опису"}</p>
                </div>
                <button className="btn" onClick={() => handleJoin(item.id)}>Приєднатися</button>
              </div>

              <div className="grid">
                <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Загальний Виробіток (Потужність)</span>
                  <h4 style={{ margin: "4px 0", color: "var(--secondary)" }}>⚡ {item.totalPower} Dirt/хв</h4>
                </div>

                <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Спільна Казна</span>
                  <h4 style={{ margin: "4px 0", color: "var(--primary)" }}>💰 {Math.floor(item.treasury)} Dirt</h4>
                </div>

                <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Учасників</span>
                  <h4 style={{ margin: "4px 0" }}>👥 {item.memberCount} гравців</h4>
                </div>

                <div style={{ background: "rgba(0,0,0,0.03)", padding: "1rem", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Найсильніший Черв'як</span>
                  <h4 style={{ margin: "4px 0", color: "var(--rarity-legendary)" }}>
                    {item.strongestWorm ? `👑 ${item.strongestWorm.name} (${item.strongestWorm.hashRate} Dirt/хв)` : "Немає"}
                  </h4>
                </div>
              </div>

              {/* Форма поповнення казни */}
              <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginTop: "0.5rem" }}>
                <input
                  type="number"
                  placeholder="Сума в Казну"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  style={{ maxWidth: "200px" }}
                />
                <button className="btn btn-secondary" onClick={handleDeposit}>
                  Поповнити Казну Коаліції
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
