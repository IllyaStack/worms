"use client";

import { useState } from "react";

export default function SideDecorations() {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <>
      {/* Кнопка для розгортання маскотів */}
      <div style={{ position: "fixed", bottom: "20px", left: "20px", zIndex: 9998 }}>
        <button
          onClick={() => setIsVisible(!isVisible)}
          style={{
            background: "linear-gradient(135deg, var(--secondary), var(--primary))",
            color: "#fff",
            border: "none",
            borderRadius: "30px",
            padding: "10px 16px",
            fontWeight: "bold",
            fontSize: "0.85rem",
            boxShadow: "0 8px 25px rgba(0, 112, 255, 0.4)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            transition: "transform 0.2s ease"
          }}
        >
          {isVisible ? "Сховати Маскотів 👁️" : "Показати Маскотів 🐛"}
        </button>
      </div>

      {/* Ліва декоративна панель зі статичним барвистим черв'яком */}
      <div className="side-decor left-decor" style={{ transform: isVisible ? "translateX(0)" : "translateX(-150%)", transition: "transform 0.5s ease" }}>
        <div className="side-decor-card">
          <svg width="120" height="220" viewBox="0 0 120 220" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="cyberWormGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00ffaa" />
                <stop offset="50%" stopColor="#0070ff" />
                <stop offset="100%" stopColor="#a000ff" />
              </linearGradient>
              <filter id="neonGlowLeft" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Хвіст та тіло кібер-черв'яка */}
            <path d="M 60 190 Q 20 160 60 130 T 60 70 Q 90 40 60 20" stroke="url(#cyberWormGrad)" strokeWidth="24" strokeLinecap="round" filter="url(#neonGlowLeft)" />
            {/* Сегменти тіла */}
            <circle cx="60" cy="180" r="10" fill="#00ffaa" opacity="0.9" />
            <circle cx="45" cy="150" r="11" fill="#00c8ff" opacity="0.9" />
            <circle cx="60" cy="120" r="11.5" fill="#0070ff" opacity="0.9" />
            <circle cx="55" cy="90" r="12" fill="#7000ff" opacity="0.9" />
            
            {/* Голова */}
            <circle cx="60" cy="30" r="16" fill="#a000ff" filter="url(#neonGlowLeft)" />
            {/* Очі */}
            <circle cx="54" cy="24" r="4" fill="#ffffff" />
            <circle cx="66" cy="24" r="4" fill="#ffffff" />
            <circle cx="55" cy="24" r="2" fill="#000000" />
            <circle cx="67" cy="24" r="2" fill="#000000" />
            {/* Посмішка */}
            <path d="M 54 34 Q 60 40 66 34" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            {/* Корона / ріжки */}
            <path d="M 50 16 L 46 6 L 56 12 L 60 2 L 64 12 L 74 6 L 70 16 Z" fill="#ffb000" />
          </svg>
          <div style={{ marginTop: "12px", textAlign: "center", fontSize: "0.75rem", fontWeight: "bold", color: "var(--primary)", textTransform: "uppercase", letterSpacing: "1px" }}>
            🐛 Неоновий Рихлитель
          </div>
        </div>
      </div>

      {/* Права декоративна панель зі статичним барвистим черв'яком */}
      <div className="side-decor right-decor" style={{ transform: isVisible ? "translateX(0)" : "translateX(150%)", transition: "transform 0.5s ease" }}>
        <div className="side-decor-card">
          <svg width="120" height="220" viewBox="0 0 120 220" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="goldWormGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffb000" />
                <stop offset="50%" stopColor="#ff0055" />
                <stop offset="100%" stopColor="#ff6600" />
              </linearGradient>
              <filter id="neonGlowRight" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Звивисте золоте тіло */}
            <path d="M 60 190 Q 100 160 60 130 T 60 70 Q 30 40 60 20" stroke="url(#goldWormGrad)" strokeWidth="24" strokeLinecap="round" filter="url(#neonGlowRight)" />
            {/* Сегменти */}
            <circle cx="60" cy="180" r="10" fill="#ff6600" opacity="0.9" />
            <circle cx="75" cy="150" r="11" fill="#ff0055" opacity="0.9" />
            <circle cx="60" cy="120" r="11.5" fill="#ff0077" opacity="0.9" />
            <circle cx="65" cy="90" r="12" fill="#ffb000" opacity="0.9" />

            {/* Голова */}
            <circle cx="60" cy="30" r="16" fill="#ffb000" filter="url(#neonGlowRight)" />
            {/* Очі */}
            <circle cx="54" cy="24" r="4" fill="#ffffff" />
            <circle cx="66" cy="24" r="4" fill="#ffffff" />
            <circle cx="53" cy="24" r="2" fill="#000" />
            <circle cx="65" cy="24" r="2" fill="#000" />
            {/* Рубінова прикраса */}
            <polygon points="60,6 64,12 60,18 56,12" fill="#ff0055" />
            {/* Крута посмішка */}
            <path d="M 52 33 Q 60 41 68 33" stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div style={{ marginTop: "12px", textAlign: "center", fontSize: "0.75rem", fontWeight: "bold", color: "var(--secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>
            👑 Золотий Імператор
          </div>
        </div>
      </div>
    </>
  );
}
