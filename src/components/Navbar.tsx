"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getWormGameTime } from "@/lib/gameTime";

export default function Navbar() {
  const { data: session } = useSession();
  const [balance, setBalance] = useState<number | null>(null);

  // Стан червоних цяток сповіщень для ВСІХ вкладок
  const [hasUnreadCB, setHasUnreadCB] = useState(false);
  const [hasUnreadNews, setHasUnreadNews] = useState(false);
  const [hasUnreadMarket, setHasUnreadMarket] = useState(false);
  const [hasUnreadInventory, setHasUnreadInventory] = useState(false);
  const [hasUnreadUsers, setHasUnreadUsers] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [hasUnreadCoalitions, setHasUnreadCoalitions] = useState(false);
  const [hasUnreadRates, setHasUnreadRates] = useState(false);

  const [gameTimeStr, setGameTimeStr] = useState("");
  const [isBurgerOpen, setIsBurgerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsBurgerOpen(false);

    // Скидання сповіщень при переході на відповідні сторінки
    if (pathname === "/bank") { setHasUnreadCB(false); localStorage.setItem("lastReadCBTime", Date.now().toString()); }
    if (pathname === "/news") { setHasUnreadNews(false); localStorage.setItem("lastReadNewsTime", Date.now().toString()); }
    if (pathname === "/marketplace") { setHasUnreadMarket(false); localStorage.setItem("lastReadMarketTime", Date.now().toString()); }
    if (pathname === "/inventory") { setHasUnreadInventory(false); localStorage.setItem("lastReadInventoryTime", Date.now().toString()); }
    if (pathname === "/users") { setHasUnreadUsers(false); localStorage.setItem("lastReadUsersTime", Date.now().toString()); }
    if (pathname === "/chat") { setHasUnreadChat(false); }
    if (pathname === "/coalitions") { setHasUnreadCoalitions(false); localStorage.setItem("lastReadCoalitionsTime", Date.now().toString()); }
    if (pathname === "/rates") { setHasUnreadRates(false); localStorage.setItem("lastReadRatesTime", Date.now().toString()); }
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

    // Перевірка оновлень для ВСІХ вкладок хедера
    const checkAllTabUpdates = async () => {
      // 1. Чат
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

      // 2. Новини
      try {
        const res = await fetch("/api/newspapers");
        if (res.ok) {
          const papers = await res.json();
          let maxArtTime = 0;
          for (const p of papers) {
            if (p.articles) {
              for (const a of p.articles) {
                const t = new Date(a.createdAt).getTime();
                if (t > maxArtTime) maxArtTime = t;
              }
            }
          }
          const lastRead = Number(localStorage.getItem("lastReadNewsTime") || 0);
          if (pathname !== "/news" && maxArtTime > lastRead) {
            setHasUnreadNews(true);
          }
        }
      } catch (e) {}

      // 3. Ринок (нові черв'яки чи екіпірування)
      try {
        const res = await fetch("/api/worms/market");
        if (res.ok) {
          const worms = await res.json();
          if (worms.length > 0) {
            const latestWorm = new Date(worms[0].createdAt).getTime();
            const lastRead = Number(localStorage.getItem("lastReadMarketTime") || 0);
            if (pathname !== "/marketplace" && latestWorm > lastRead) {
              setHasUnreadMarket(true);
            }
          }
        }
      } catch (e) {}

      // 4. Курс (коливання)
      try {
        const res = await fetch("/api/rates");
        if (res.ok) {
          const ratesData = await res.json();
          const updated = new Date(ratesData.updatedAt).getTime();
          const lastRead = Number(localStorage.getItem("lastReadRatesTime") || 0);
          if (pathname !== "/rates" && updated > lastRead) {
            setHasUnreadRates(true);
          }
        }
      } catch (e) {}
    };

    fetchBalance();
    checkAllTabUpdates();

    const interval = setInterval(() => {
      fetchBalance();
      checkAllTabUpdates();
    }, 3000);

    return () => {
      clearInterval(timeInterval);
      clearInterval(interval);
    };
  }, [session, pathname]);

  const renderRedDot = (show: boolean) => {
    if (!show) return null;
    return (
      <span style={{
        display: 'inline-block',
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: '#ff3333',
        boxShadow: '0 0 10px #ff3333',
        marginLeft: '6px',
        verticalAlign: 'middle'
      }} />
    );
  };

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
      
      {/* Центральні Посилання зі світлодіодними цятками сповіщень */}
      <div className="nav-links" style={{ display: 'flex', gap: '1.4rem', alignItems: 'center' }}>
        <Link href="/bank" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Центрабанк
          {renderRedDot(hasUnreadCB)}
        </Link>

        <Link href="/news" className="nav-link" style={{ position: 'relative', padding: '6px 10px', fontWeight: hasUnreadNews ? 'bold' : 'normal' }}>
          Новини
          {renderRedDot(hasUnreadNews)}
        </Link>

        <Link href="/marketplace" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Ринок
          {renderRedDot(hasUnreadMarket)}
        </Link>

        <Link href="/inventory" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Інвентар
          {renderRedDot(hasUnreadInventory)}
        </Link>

        <Link href="/users" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Гравці
          {renderRedDot(hasUnreadUsers)}
        </Link>
        
        <Link href="/chat" className="nav-link" style={{ position: 'relative', padding: '6px 10px', fontWeight: hasUnreadChat ? 'bold' : 'normal' }}>
          Чат
          {renderRedDot(hasUnreadChat)}
        </Link>

        <Link href="/coalitions" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Коаліції
          {renderRedDot(hasUnreadCoalitions)}
        </Link>

        <Link href="/rates" className="nav-link" style={{ position: 'relative', padding: '6px 10px' }}>
          Курс
          {renderRedDot(hasUnreadRates)}
        </Link>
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
