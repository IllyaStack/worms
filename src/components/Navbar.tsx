"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getWormGameTime } from "@/lib/gameTime";

export default function Navbar() {
  const { data: session } = useSession();
  const [balance, setBalance] = useState<number | null>(null);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [hasUnreadNews, setHasUnreadNews] = useState(false);
  const [hasUnreadCB, setHasUnreadCB] = useState(false);
  const [gameTimeStr, setGameTimeStr] = useState("");
  const [isBurgerOpen, setIsBurgerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsBurgerOpen(false);
    if (pathname === "/chat") {
      setHasUnreadChat(false);
    }
    if (pathname === "/news") {
      setHasUnreadNews(false);
      localStorage.setItem("lastReadNewsTime", Date.now().toString());
    }
    if (pathname === "/bank") {
      setHasUnreadCB(false);
      localStorage.setItem("lastReadCBTime", Date.now().toString());
    }
  }, [pathname]);

  useEffect(() => {
    const updateGameTime = () => {
      const gt = getWormGameTime();
      setGameTimeStr(gt.formattedString);
    };

    updateGameTime();
    const timeInterval = setInterval(updateGameTime, 1000);

    const fetchBalance = async () => {
      if (session) {
        try {
          const res = await fetch("/api/user/me");
          if (res.ok) {
            const data = await res.json();
            setBalance(data.balance);
          }
        } catch (e) {}
      }
    };

    const checkChatUnread = async () => {
      try {
        const res = await fetch("/api/chat?type=GLOBAL");
        if (res.ok) {
          const msgs = await res.json();
          if (msgs.length > 0) {
            const latestId = msgs[msgs.length - 1].id;
            const lastRead = localStorage.getItem("lastReadChatMsgId");
            if (pathname !== "/chat" && lastRead !== latestId) {
              setHasUnreadChat(true);
            }
          }
        }
      } catch (e) {}
    };

    const checkNewsAndCBUnread = async () => {
      try {
        const res = await fetch("/api/newspapers");
        if (res.ok) {
          const papers = await res.json();
          let latestCreated = 0;
          for (const paper of papers) {
            if (paper.articles && paper.articles.length > 0) {
              for (const art of paper.articles) {
                const t = new Date(art.createdAt).getTime();
                if (t > latestCreated) latestCreated = t;
              }
            }
          }
          if (latestCreated > 0) {
            const lastNewsRead = Number(localStorage.getItem("lastReadNewsTime") || 0);
            if (pathname !== "/news" && latestCreated > lastNewsRead) {
              setHasUnreadNews(true);
            }
          }
        }
      } catch (e) {}
    };

    fetchBalance();
    checkChatUnread();
    checkNewsAndCBUnread();

    const interval = setInterval(() => {
      fetchBalance();
      checkChatUnread();
      checkNewsAndCBUnread();
    }, 3000);

    return () => {
      clearInterval(timeInterval);
      clearInterval(interval);
    };
  }, [session, pathname]);

  return (
    <nav className="navbar" style={{ position: 'relative', zIndex: 100, padding: '0.8rem 2rem' }}>
      {/* Лівий блок */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
        <Link href="/" className="nav-link" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)' }}>
          WORM-PLACE
        </Link>
        <span style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.06)', padding: '5px 12px', borderRadius: '14px', color: 'var(--primary)', border: '1px solid var(--border)' }}>
          {gameTimeStr || "⏳ Ігровий час..."}
        </span>
      </div>
      
      {/* Центральні Посилання */}
      <div className="nav-links" style={{ display: 'flex', gap: '1.4rem', alignItems: 'center' }}>
        <Link href="/bank" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Центрабанк
          {hasUnreadCB && (
            <span style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#ff3333',
              boxShadow: '0 0 8px #ff3333',
              marginLeft: '5px',
              verticalAlign: 'middle'
            }} />
          )}
        </Link>

        <Link href="/news" className="nav-link" style={{ position: 'relative', padding: '6px 10px', fontWeight: hasUnreadNews ? 'bold' : 'normal' }}>
          Новини
          {hasUnreadNews && (
            <span style={{
              display: 'inline-block',
              width: '9px',
              height: '9px',
              borderRadius: '50%',
              background: '#ff3333',
              boxShadow: '0 0 10px #ff3333',
              marginLeft: '5px',
              verticalAlign: 'middle'
            }} />
          )}
        </Link>

        <Link href="/marketplace" className="nav-link" style={{ padding: '6px 10px' }}>Ринок</Link>
        <Link href="/inventory" className="nav-link" style={{ padding: '6px 10px' }}>Інвентар</Link>
        <Link href="/users" className="nav-link" style={{ padding: '6px 10px' }}>Гравці</Link>
        
        <Link href="/chat" className="nav-link" style={{ position: 'relative', padding: '6px 10px', fontWeight: hasUnreadChat ? 'bold' : 'normal' }}>
          Чат
          {hasUnreadChat && (
            <span style={{
              display: 'inline-block',
              width: '9px',
              height: '9px',
              borderRadius: '50%',
              background: '#ff3333',
              boxShadow: '0 0 10px #ff3333',
              marginLeft: '6px',
              verticalAlign: 'middle'
            }} />
          )}
        </Link>

        <Link href="/coalitions" className="nav-link" style={{ padding: '6px 10px' }}>Коаліції</Link>
        <Link href="/rates" className="nav-link" style={{ padding: '6px 10px' }}>Курс</Link>
      </div>

      {/* Правий блок */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
        {session ? (
          <>
            <div className="glass-panel" style={{ padding: '6px 16px', borderRadius: '20px', fontSize: '0.85rem' }}>
              👤 <b style={{ marginRight: '6px' }}>{session.user?.name || "Гравець"}</b> | <span className="text-gradient" style={{ fontWeight: 'bold', marginLeft: '4px' }}>{balance !== null ? Math.floor(balance) : '...'} Dirt</span>
            </div>
            <button className="btn btn-secondary" onClick={() => signOut()} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>Вийти</button>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Read-Only</span>
            <Link href="/login" className="btn" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>Увійти</Link>
          </div>
        )}

        <button
          className="btn btn-secondary"
          onClick={() => setIsBurgerOpen(!isBurgerOpen)}
          style={{ padding: '6px 14px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          ☰ Меню
        </button>
      </div>

      {/* Бургер Меню */}
      {isBurgerOpen && (
        <div
          className="glass-panel"
          style={{
            position: 'absolute',
            top: '70px',
            right: '20px',
            width: '250px',
            padding: '1.2rem',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            border: '1px solid var(--border)',
            background: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(15px)'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>
            🛠️ Додаткові Розділи
          </div>

          <Link href="/map" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            🗺️ Мапа Територій
          </Link>

          <Link href="/craft" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            🔨 Крафт Черв'яків
          </Link>

          <Link href="/trade" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            🔄 Трейд (P2P Обмін)
          </Link>

          <Link href="/cases" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            📦 Скриньки та Кейси
          </Link>

          <Link href="/agency" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            🛡️ Агентство Ризиків
          </Link>

          <Link href="/guide" className="nav-link" style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
            📖 Довідник Гри
          </Link>
        </div>
      )}
    </nav>
  );
}
