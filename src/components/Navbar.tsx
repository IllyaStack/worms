"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { getWormGameTime } from "@/lib/gameTime";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [balance, setBalance] = useState<number | null>(null);
  const [gameTimeStr, setGameTimeStr] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const username = session?.user?.name || (session?.user as any)?.username || "Гравець";

  // Світлодіодні цятки сповіщень для кожної вкладки
  const [hasUnreadCB, setHasUnreadCB] = useState(false);
  const [hasUnreadNews, setHasUnreadNews] = useState(false);
  const [hasUnreadMarket, setHasUnreadMarket] = useState(false);
  const [hasUnreadInventory, setHasUnreadInventory] = useState(false);
  const [hasUnreadUsers, setHasUnreadUsers] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [hasUnreadCoalitions, setHasUnreadCoalitions] = useState(false);
  const [hasUnreadRates, setHasUnreadRates] = useState(false);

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

    const checkAllTabUpdates = async () => {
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

  useEffect(() => {
    if (pathname === "/chat") setHasUnreadChat(false);
    else if (pathname === "/news") {
      setHasUnreadNews(false);
      localStorage.setItem("lastReadNewsTime", Date.now().toString());
    } else if (pathname === "/marketplace") {
      setHasUnreadMarket(false);
      localStorage.setItem("lastReadMarketTime", Date.now().toString());
    } else if (pathname === "/rates") {
      setHasUnreadRates(false);
      localStorage.setItem("lastReadRatesTime", Date.now().toString());
    } else if (pathname === "/bank") setHasUnreadCB(false);
    else if (pathname === "/inventory") setHasUnreadInventory(false);
    else if (pathname === "/users") setHasUnreadUsers(false);
    else if (pathname === "/coalitions") setHasUnreadCoalitions(false);
  }, [pathname]);

  const renderRedDot = (condition: boolean) => {
    if (!condition) return null;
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
        <Link href="/" className="nav-link" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center' }}>
          WORM-PLACE
          <span style={{ fontSize: '0.65rem', background: 'linear-gradient(90deg, #10b981, #0284c7)', color: '#fff', padding: '3px 8px', borderRadius: '8px', marginLeft: '6px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
            Патч #6 (The Great Economy 🌾💎)
          </span>
        </Link>
        <span style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.06)', padding: '5px 12px', borderRadius: '14px', color: 'var(--primary)', border: '1px solid var(--border)' }}>
          {gameTimeStr || "⏳ Ігровий час..."}
        </span>
      </div>
      
      {/* Центральні Посилання зі світлодіодними цятками сповіщень */}
      <div className="nav-links" style={{ display: 'flex', gap: '1.4rem', alignItems: 'center' }}>
        <Link href="/government" className="nav-link" style={{ position: 'relative', padding: '6px 10px', color: '#a000ff', fontWeight: 'bold' }}>
          🏛️ Уряд & Президент
        </Link>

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
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {session ? (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-main)',
              fontWeight: 700,
              fontSize: '0.9rem',
              background: 'rgba(255,255,255,0.06)',
              padding: '6px 12px',
              borderRadius: '16px',
              border: '1px solid var(--border)'
            }}>
              <span>👤</span> {username}
            </div>

            {balance !== null && (
              <div style={{
                background: 'rgba(0,112,255,0.1)',
                border: '1px solid var(--primary)',
                padding: '6px 14px',
                borderRadius: '20px',
                fontWeight: 700,
                color: 'var(--primary)',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                <span>💰</span> {balance.toLocaleString()} Dirt
              </div>
            )}

            <button 
              onClick={() => signOut()}
              className="btn btn-secondary"
              style={{ padding: '6px 14px', fontSize: '0.85rem' }}
            >
              Вихід
            </button>
          </>
        ) : (
          <Link href="/login" className="btn" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
            Увійти
          </Link>
        )}

        {/* Додаткове Бургер-Меню */}
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              fontSize: '1.2rem',
              color: 'var(--primary)',
              cursor: 'pointer',
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>🛠️</span>
            <span style={{ fontSize: "0.85rem", fontWeight: "bold" }}>Розділи</span>
          </button>

          {mobileMenuOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 10px)',
              right: 0,
              width: '280px',
              background: '#151b28',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '20px',
              padding: '1.2rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.7)',
              zIndex: 999
            }}>
              <div style={{
                fontSize: '0.82rem',
                color: '#7f93b0',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                fontWeight: 800,
                marginBottom: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                🛠️ ДОДАТКОВІ РОЗДІЛИ
              </div>

              <Link
                href="/government"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(160, 0, 255, 0.15)', border: '1px solid rgba(160, 0, 255, 0.4)',
                  color: '#a000ff', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>🏛️</span> Уряд & Президент
              </Link>

              <Link
                href="/trade"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(0, 204, 136, 0.15)', border: '1px solid rgba(0, 204, 136, 0.4)',
                  color: '#00cc88', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>💱</span> Біржа FOREX & Трейд
              </Link>

              <Link
                href="/agency"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(0, 112, 255, 0.15)', border: '1px solid rgba(0, 112, 255, 0.4)',
                  color: '#0070ff', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>🏢</span> Агентство Ризиків & Консалтингу
              </Link>

              <Link
                href="/academy"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(255, 0, 85, 0.12)', border: '1px solid rgba(255, 0, 85, 0.3)',
                  color: '#ff0055', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>🪖</span> Військова Академія
              </Link>

              <Link
                href="/map"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(0, 255, 170, 0.12)', border: '1px solid rgba(0, 255, 170, 0.3)',
                  color: '#00ffaa', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>🗺️</span> Мапа Територій
              </Link>

              <Link
                href="/craft"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#a6b4c9', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>🔨</span> Крафт Черв'яків
              </Link>

              <Link
                href="/cases"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#a6b4c9', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>📦</span> Скриньки та Кейси
              </Link>

              <Link
                href="/guide"
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#a6b4c9', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none'
                }}
              >
                <span>📖</span> Довідник Гри
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
