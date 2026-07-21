"use client";

import { useEffect, useRef } from "react";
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
  const isInitialRunRef = useRef(true);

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

  useEffect(() => {
    if (!session || !currentUserId) return;

    const checkUpdates = async () => {
      // 1. ТРЕЙДИ (приходить новий трейд)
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

      // 2. ЧАТИ (Загальний та Коаліційний)
      try {
        // Загальний чат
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

        // Чат коаліції (якщо є в коаліції)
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

      // 3. КОАЛІЦІЇ (Запити на вступ / Прийняття у коаліцію)
      try {
        const resCoal = await fetch("/api/coalitions");
        if (resCoal.ok) {
          const coalitions = await resCoal.json();
          let myCurrentCoalId: string | null = null;

          for (const c of coalitions) {
            const isMember = c.members?.some((m: any) => m.id === currentUserId);
            if (isMember) myCurrentCoalId = c.id;

            // Якщо поточний юзер — лідер, перевіряємо запити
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

          // Перевіряємо чи прийняли в коаліцію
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

      // 4. ГАЗЕТИ ТА БАНКИ (Закриття регулятором / Банкрутство)
      try {
        // Газети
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

        // Банки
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

  return null; // Компонент працює фоново без відображення
}
