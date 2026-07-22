"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

export default function GlobalNotificationManager() {
  const { data: session } = useSession();
  const currentUserId = (session?.user as any)?.id;

  // Рефи для збереження попереднього стану та запобігання дублюванню сповіщень
  const seenTradeOfferIdsRef = useRef<Set<string>>(new Set());
  const seenChatMsgIdsRef = useRef<Set<string>>(new Set());
  const seenCoalitionReqIdsRef = useRef<Set<string>>(new Set());
  const userCoalitionIdRef = useRef<string | null>(null);
  const closedNewspapersRef = useRef<Set<string>>(new Set());
  const closedBanksRef = useRef<Set<string>>(new Set());
  const sectorCoalitionMapRef = useRef<Map<string, string | null>>(new Map());
  const isInitialRunRef = useRef(true);

  // Стейт для відображення ДУЖЕ СЕРЙОЗНОГО критичного сповіщення про втрату території
  const [criticalAlert, setCriticalAlert] = useState<{ title: string; text: string; time: string } | null>(null);

  // Запит дозволу на браузерні Push-сповіщення
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, []);

  const sendPushNotification = (title: string, body: string, icon = "🔔") => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(`${icon} ${title}`, {
          body,
          icon: "/favicon.ico"
        });
      } catch (e) {}
    }
  };

  // Звуковий сигнал сирени при втраті території
  const playAlarmSound = () => {
    if (typeof window === "undefined") return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch siren
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {}
  };

  useEffect(() => {
    if (!session || !currentUserId) return;

    const checkUpdates = async () => {
      // 1. СЕКТОРИ ТА КАРТА (Захоплення земель & ДУЖЕ СЕРЙОЗНА ТРИВОГА)
      try {
        const resMap = await fetch("/api/map");
        if (resMap.ok) {
          const mapData = await resMap.json();
          const sectors = mapData.sectors || [];
          const userCoalitionId = mapData.user?.coalitionId || null;

          for (const sec of sectors) {
            const prevCoalitionId = sectorCoalitionMapRef.current.get(sec.id);
            const currentCoalitionId = sec.coalitionId || null;

            if (!isInitialRunRef.current && prevCoalitionId !== undefined && prevCoalitionId !== currentCoalitionId) {
              // 🚨 СЕРЙОЗНА ТРИВОГА: Захопили САМЕ ВАШУ землю!
              if (userCoalitionId && prevCoalitionId === userCoalitionId && currentCoalitionId !== userCoalitionId) {
                playAlarmSound();

                const title = `🚨🚨 ТРИВОГА! ВОРОГ ЗАХОПИВ ВАШ СЕКТОР "${sec.name}"!`;
                const text = `Ворожа коаліція "${sec.coalition?.name || 'Ворог'}" розбила оборону та захопила Сектор ${sec.code}! Усі ваші черв'яки гарнізону потрапили у полон з 10 HP!`;

                setCriticalAlert({
                  title,
                  text,
                  time: new Date().toLocaleTimeString()
                });

                sendPushNotification(
                  "🚨 ТРИВОГА! ВТРАТА ТЕРИТОРІЇ!",
                  text,
                  "💥"
                );
              }
              // ⚔️ Звичайне сповіщення: Захоплено будь-яку іншу землю
              else {
                sendPushNotification(
                  `⚔️ Сектор захоплено: ${sec.name}`,
                  `Сектор ${sec.code} опинився під контролем коаліції "${sec.coalition?.name || 'Без назви'}"!`,
                  "🗺️"
                );
              }
            }

            sectorCoalitionMapRef.current.set(sec.id, currentCoalitionId);
          }
        }
      } catch (e) {}

      // 2. ТРЕЙДИ
      try {
        const res = await fetch("/api/trade");
        if (res.ok) {
          const data = await res.json();
          const incoming = data.incoming || [];
          for (const offer of incoming) {
            if (offer.status === "PENDING") {
              if (!seenTradeOfferIdsRef.current.has(offer.id)) {
                if (!isInitialRunRef.current) {
                  sendPushNotification(
                    "Нова пропозиція Трейду!",
                    `Гравець ${offer.sender?.username || 'Гравець'} пропонує вам обмін черв'яками!`,
                    "🔄"
                  );
                }
                seenTradeOfferIdsRef.current.add(offer.id);
              }
            }
          }
        }
      } catch (e) {}

      // 3. ЧАТИ (Загальний та Коаліційний)
      try {
        const resGlobal = await fetch("/api/chat?type=GLOBAL");
        if (resGlobal.ok) {
          const msgs = await resGlobal.json();
          for (const msg of msgs) {
            if (!seenChatMsgIdsRef.current.has(msg.id)) {
              if (!isInitialRunRef.current && msg.senderId !== currentUserId) {
                sendPushNotification(
                  `Чат: ${msg.sender?.username || 'Гравець'}`,
                  msg.text,
                  "💬"
                );
              }
              seenChatMsgIdsRef.current.add(msg.id);
            }
          }
        }

        const resCoalChat = await fetch("/api/chat?type=COALITION");
        if (resCoalChat.ok) {
          const msgs = await resCoalChat.json();
          if (Array.isArray(msgs)) {
            for (const msg of msgs) {
              if (!seenChatMsgIdsRef.current.has(msg.id)) {
                if (!isInitialRunRef.current && msg.senderId !== currentUserId) {
                  sendPushNotification(
                    `Чат Коаліції: ${msg.sender?.username || 'Учасник'}`,
                    msg.text,
                    "🛡️"
                  );
                }
                seenChatMsgIdsRef.current.add(msg.id);
              }
            }
          }
        }
      } catch (e) {}

      // 4. КОАЛІЦІЇ
      try {
        const resCoal = await fetch("/api/coalitions");
        if (resCoal.ok) {
          const coalitions = await resCoal.json();
          let myCurrentCoalId: string | null = null;

          for (const c of coalitions) {
            const isMember = c.members?.some((m: any) => m.id === currentUserId);
            if (isMember) myCurrentCoalId = c.id;

            if (c.leaderId === currentUserId && c.pendingRequests) {
              for (const req of c.pendingRequests) {
                if (!seenCoalitionReqIdsRef.current.has(req.id)) {
                  if (!isInitialRunRef.current) {
                    sendPushNotification(
                      "Запит у коаліцію!",
                      `Гравець ${req.username} надіслав запит на вступ до вашої коаліції '${c.name}'!`,
                      "📩"
                    );
                  }
                  seenCoalitionReqIdsRef.current.add(req.id);
                }
              }
            }
          }

          if (userCoalitionIdRef.current === null && myCurrentCoalId !== null) {
            if (!isInitialRunRef.current) {
              sendPushNotification(
                "Вас прийняли у коаліцію!",
                "Вітаємо! Ваш запит на вступ підтверджено лідером.",
                "🎉"
              );
            }
          }
          userCoalitionIdRef.current = myCurrentCoalId;
        }
      } catch (e) {}

      // 5. ГАЗЕТИ ТА БАНКИ
      try {
        const resNews = await fetch("/api/newspapers");
        if (resNews.ok) {
          const papers = await resNews.json();
          for (const p of papers) {
            if (p.ownerId === currentUserId && p.isClosed) {
              if (!closedNewspapersRef.current.has(p.id)) {
                if (!isInitialRunRef.current) {
                  sendPushNotification(
                    "ВАШУ ГАЗЕТУ ЗАКРИТО!",
                    `Регулятор ЦБ закрив видавництво '${p.name}' через скарги. Сплатіть штраф для відновлення.`,
                    "🚨"
                  );
                }
                closedNewspapersRef.current.add(p.id);
              }
            }
          }
        }

        const resBank = await fetch("/api/bank");
        if (resBank.ok) {
          const bankData = await resBank.json();
          const banks = bankData.banks || [];
          for (const b of banks) {
            if (b.ownerId === currentUserId && (b.isBankrupt || b.isClosedByCB)) {
              if (!closedBanksRef.current.has(b.id)) {
                if (!isInitialRunRef.current) {
                  sendPushNotification(
                    "ВАШ БАНК ЗАКРИТО / БАНКРУТ!",
                    `Регулятор ЦБ відкликав ліцензію банку '${b.name}' через дефіцит резервів.`,
                    "🏚️"
                  );
                }
                closedBanksRef.current.add(b.id);
              }
            }
          }
        }
      } catch (e) {}

      if (isInitialRunRef.current) {
        isInitialRunRef.current = false;
      }
    };

    checkUpdates();
    const interval = setInterval(checkUpdates, 3500);
    return () => clearInterval(interval);
  }, [session, currentUserId]);

  return (
    <>
      {/* 🚨 ДУЖЕ СЕРЙОЗНИЙ БАНЕР ТРИВОГИ ПРИ ВТРАТІ ТЕРИТОРІЇ */}
      {criticalAlert && (
        <div style={{
          position: "fixed",
          top: "15px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 99999,
          width: "90%",
          maxWidth: "700px",
          background: "linear-gradient(135deg, #7f1d1d, #b91c1c)",
          border: "3px solid #ff0055",
          borderRadius: "20px",
          boxShadow: "0 0 40px rgba(255, 0, 85, 0.8), 0 10px 30px rgba(0, 0, 0, 0.9)",
          padding: "1.2rem 1.6rem",
          color: "#ffffff",
          animation: "pulse 1.5s infinite"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
            <div>
              <div style={{ fontSize: "1.25rem", fontWeight: "900", color: "#ffd700", textShadow: "0 0 10px #ff0055", display: "flex", alignItems: "center", gap: "8px" }}>
                {criticalAlert.title}
              </div>
              <p style={{ margin: "8px 0 0", fontSize: "0.95rem", lineHeight: "1.5", fontWeight: "600", color: "#fef2f2" }}>
                {criticalAlert.text}
              </p>
              <div style={{ fontSize: "0.78rem", color: "#fca5a5", marginTop: "6px" }}>
                🕒 Час тривоги: {criticalAlert.time}
              </div>
            </div>

            <button
              onClick={() => setCriticalAlert(null)}
              style={{
                background: "#000000",
                color: "#ffffff",
                border: "2px solid #ffffff",
                padding: "8px 16px",
                borderRadius: "12px",
                fontWeight: "bold",
                cursor: "pointer",
                fontSize: "0.88rem",
                boxShadow: "0 0 10px rgba(0,0,0,0.5)"
              }}
            >
              Зрозуміло (Закрити)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
