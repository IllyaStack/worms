"use client";

import { useEffect, useState, useRef } from "react";

interface PlayerTerritory {
  id: string;
  name: string;
  wormCount: number;
  hashRate: number;
  coalitionName?: string;
  color: string;
  x: number;
  y: number;
  radius: number;
}

interface Landmark {
  name: string;
  icon: string;
  x: number;
  y: number;
  description: string;
  color: string;
}

export default function MapPage() {
  const [players, setPlayers] = useState<PlayerTerritory[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerTerritory | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(null);
  
  // Drag & Pan state
  const [offset, setOffset] = useState({ x: 500, y: 320 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const colors = ["#00f2fe", "#4facfe", "#ff0844", "#ffb199", "#f6d365", "#fda085", "#a1c4fd", "#c2e9fb"];

  const landmarks: Landmark[] = [
    { name: "🏛️ Замок Центрабанку", icon: "🏛️", x: 0, y: 0, description: "Головна фінансова цитадель та емісійний центр країни.", color: "#ffd700" },
    { name: "🌋 Вулканічна Долина", icon: "🌋", x: -380, y: -260, description: "Гарячий геотермальний разлом з високим вмістом мінералів.", color: "#ff4d4d" },
    { name: "🏔️ Титанові Гряди", icon: "🏔️", x: 380, y: -290, description: "Високогірні поклади родовищ титану.", color: "#00f2fe" },
    { name: "🌊 Глибоке Підземне Озеро", icon: "🌊", x: -350, y: 320, description: "Джерело зволоження для крафту та росту черв'яків.", color: "#33bbff" },
    { name: "💎 Кристальний Пік", icon: "💎", x: 360, y: 310, description: "Рідкісні поклади самоцвітів та кейсових скарбів.", color: "#bf55ec" },
    { name: "🌿 Басейн Родючого Гумусу", icon: "🌿", x: 0, y: -400, description: "Найбагатший ґрунт з максимальним приростом продуктивності.", color: "#2ecc71" }
  ];

  useEffect(() => {
    const fetchTerritories = async () => {
      try {
        const res = await fetch("/api/users");
        if (res.ok) {
          const rawUsers = await res.json();
          const mapped: PlayerTerritory[] = rawUsers.map((u: any, idx: number) => {
            const wormCount = u.worms ? u.worms.length : 1;
            const hashRate = u.worms ? u.worms.reduce((acc: number, w: any) => acc + w.hashRate, 0) : 5;
            
            // Радіус залежить від кількості черв'яків та продуктивності
            const radius = Math.min(200, Math.max(60, 55 + wormCount * 30 + Math.sqrt(hashRate) * 5));

            const angle = (idx / (rawUsers.length || 1)) * Math.PI * 2;
            const dist = 200 + (idx % 3) * 100;
            const x = Math.cos(angle) * dist + (idx * 25 % 80);
            const y = Math.sin(angle) * dist + (idx * 15 % 60);

            return {
              id: u.id,
              name: u.username,
              wormCount,
              hashRate: Math.round(hashRate * 10) / 10,
              coalitionName: u.coalition ? u.coalition.name : undefined,
              color: colors[idx % colors.length],
              x,
              y,
              radius
            };
          });
          setPlayers(mapped);
        }
      } catch (e) {}
    };
    fetchTerritories();
  }, []);

  // Отрисовка преміальної карти з анімованими територіями
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);

    // 1. Фонова топографічна сітка
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
    for (let x = -1500; x <= 1500; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, -1500);
      ctx.lineTo(x, 1500);
      ctx.stroke();
    }
    for (let y = -1500; y <= 1500; y += 80) {
      ctx.beginPath();
      ctx.moveTo(-1500, y);
      ctx.lineTo(1500, y);
      ctx.stroke();
    }

    // 2. Межі географічних орієнтирів
    landmarks.forEach(lm => {
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 160, 0, Math.PI * 2);
      ctx.fillStyle = `${lm.color}11`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(lm.x, lm.y, 160, 0, Math.PI * 2);
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `${lm.color}55`;
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 3. Зв'язуючі неонові арки між територіями
    ctx.lineWidth = 2;
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const p1 = players[i];
        const p2 = players[j];
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        if (dist < 450) {
          const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
          grad.addColorStop(0, `${p1.color}44`);
          grad.addColorStop(1, `${p2.color}44`);
          ctx.strokeStyle = grad;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.bezierCurveTo(p1.x + 50, p1.y - 50, p2.x - 50, p2.y + 50, p2.x, p2.y);
          ctx.stroke();
        }
      }
    }

    // 4. Органічні неонові території гравців
    players.forEach((p) => {
      const isSelected = selectedPlayer?.id === p.id;

      // Радіальний градієнт території
      const grad = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.radius);
      grad.addColorStop(0, `${p.color}55`);
      grad.addColorStop(0.75, `${p.color}15`);
      grad.addColorStop(1, `${p.color}00`);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Осяйна плавна лінія кордону
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.lineWidth = isSelected ? 4 : 2;
      ctx.strokeStyle = isSelected ? "#ffffff" : p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = isSelected ? 20 : 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Центральне ядро / Прапор володаря
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Текстові підписи (Ім'я + Кількість черв'яків + Площа)
      ctx.font = "bold 13px Inter, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(`👤 ${p.name}`, p.x, p.y - p.radius - 12);

      ctx.font = "11px Inter, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillText(`🐛 ${p.wormCount} черв'яків (${Math.round(p.radius * 8)} га)`, p.x, p.y - p.radius + 6);
    });

    // 5. Позначки регіонів
    landmarks.forEach(lm => {
      ctx.font = "bold 14px Inter, sans-serif";
      ctx.fillStyle = lm.color;
      ctx.textAlign = "center";
      ctx.fillText(`${lm.icon} ${lm.name}`, lm.x, lm.y);
    });

    ctx.restore();
  }, [players, offset, zoom, selectedPlayer]);

  // Перетягування карти
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left - offset.x) / zoom;
    const clickY = (e.clientY - rect.top - offset.y) / zoom;

    const clickedLm = landmarks.find(lm => Math.hypot(lm.x - clickX, lm.y - clickY) <= 70);
    if (clickedLm) {
      setSelectedLandmark(clickedLm);
      setSelectedPlayer(null);
      return;
    }

    const clicked = players.find(p => Math.hypot(p.x - clickX, p.y - clickY) <= p.radius);
    setSelectedPlayer(clicked || null);
    setSelectedLandmark(null);
  };

  return (
    <div className="container" style={{ maxWidth: "100%", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem" }}>
        <div>
          <h2>🗺️ Інтерактивна Мапа Територій та Географічних Регіонів</h2>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>
            Чим більше у гравця черв'яків — тим більша площа його території! Затисніть ліву кнопку миші та гортайте по карті.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
          <button className="btn btn-secondary" onClick={() => setZoom(z => Math.min(z + 0.2, 2.2))}>🔍 +</button>
          <button className="btn btn-secondary" onClick={() => setZoom(z => Math.max(z - 0.2, 0.4))}>🔍 -</button>
          <button className="btn btn-secondary" onClick={() => { setOffset({ x: 500, y: 320 }); setZoom(1); }}>🎯 Центр</button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "1.5rem" }}>
        
        {/* Преміальне полотно мапи */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "650px",
            borderRadius: "20px",
            overflow: "hidden",
            background: "radial-gradient(circle at center, #0b132b 0%, #03071e 100%)",
            border: "2px solid var(--border)",
            boxShadow: "0 15px 35px rgba(0,0,0,0.6)",
            cursor: isDragging ? "grabbing" : "grab"
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleCanvasClick}
        >
          <canvas
            ref={canvasRef}
            width={1000}
            height={650}
            style={{ width: "100%", height: "100%", display: "block" }}
          />
        </div>

        {/* Деталі виділеного об'єкта */}
        <div>
          <div className="glass-panel" style={{ padding: "1.6rem", position: "sticky", top: "100px" }}>
            <h3>📍 Деталі Сектора</h3>

            {selectedLandmark ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1.2rem" }}>
                <h4 style={{ color: selectedLandmark.color, margin: 0, fontSize: "1.2rem" }}>{selectedLandmark.icon} {selectedLandmark.name}</h4>
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.5" }}>{selectedLandmark.description}</p>
                <div style={{ fontSize: "0.85rem", background: "rgba(0,0,0,0.05)", padding: "10px 14px", borderRadius: "10px" }}>
                  <b>Тип об'єкта:</b> Нейтральний географічний регіон
                </div>
              </div>
            ) : selectedPlayer ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1.2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "var(--text-muted)" }}>Володар території:</span>
                  <b style={{ fontSize: "1.2rem", color: selectedPlayer.color }}>👤 {selectedPlayer.name}</b>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Популяція черв'яків:</span>
                  <b>🐛 {selectedPlayer.wormCount} шт.</b>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Загальний виробіток:</span>
                  <b className="text-gradient">+{selectedPlayer.hashRate} Dirt/хв</b>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Занята площа:</span>
                  <b>📐 {Math.round(selectedPlayer.radius * 8)} га</b>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Коаліція:</span>
                  <b>{selectedPlayer.coalitionName ? `🏰 ${selectedPlayer.coalitionName}` : "Незалежний гравець"}</b>
                </div>
              </div>
            ) : (
              <p style={{ color: "var(--text-muted)", marginTop: "1rem" }}>
                Затисніть мишку для переміщення та натисніть на будь-яку територію або регіон!
              </p>
            )}

            <h4 style={{ marginTop: "2rem", marginBottom: "0.8rem" }}>🗺️ Географічні Орієнтири</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxHeight: "220px", overflowY: "auto" }}>
              {landmarks.map((lm, idx) => (
                <div
                  key={idx}
                  onClick={() => { setSelectedLandmark(lm); setSelectedPlayer(null); }}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.85rem",
                    padding: "8px 12px",
                    background: selectedLandmark?.name === lm.name ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.03)",
                    borderRadius: "8px",
                    cursor: "pointer"
                  }}
                >
                  <span style={{ color: lm.color, fontWeight: "bold" }}>{lm.icon} {lm.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
