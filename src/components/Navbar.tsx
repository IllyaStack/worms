"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

export default function Navbar() {
  const { data: session } = useSession();
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (session) {
      const fetchBalance = async () => {
        try {
          const res = await fetch("/api/user/me");
          if (res.ok) {
            const data = await res.json();
            setBalance(data.balance);
          }
        } catch (e) {
          console.error(e);
        }
      };
      
      fetchBalance();
      const interval = setInterval(fetchBalance, 30000);
      return () => clearInterval(interval);
    }
  }, [session]);

  return (
    <nav className="navbar">
      <Link href="/" className="nav-link" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary)' }}>
        WORM-PLACE
      </Link>
      
      <div className="nav-links">
        <Link href="/marketplace" className="nav-link">Ринок</Link>
        <Link href="/inventory" className="nav-link">Інвентар</Link>
        <Link href="/users" className="nav-link">Гравці</Link>
        <Link href="/craft" className="nav-link">Крафт</Link>
        <Link href="/trade" className="nav-link">Трейд</Link>
        <Link href="/cases" className="nav-link">Кейси</Link>
        <Link href="/coalitions" className="nav-link">Коаліції</Link>
        <Link href="/chat" className="nav-link">Чат</Link>
        <Link href="/bank" className="nav-link">Центрабанк</Link>
        <Link href="/news" className="nav-link">Новини</Link>
        <Link href="/rates" className="nav-link">Курс Землі</Link>
        <Link href="/agency" className="nav-link">🛡️ Ризики</Link>
        <Link href="/guide" className="nav-link">📖 Довідник</Link>

        {session ? (
          <>
            <div className="glass-panel" style={{ padding: '5px 15px', borderRadius: '20px', fontSize: '0.9rem' }}>
              👤 <b style={{ marginRight: '6px' }}>{session.user?.name || "Гравець"}</b> | <span className="text-gradient" style={{ fontWeight: 'bold', marginLeft: '6px' }}>{balance !== null ? Math.floor(balance) : '...'} Dirt</span>
            </div>
            <button className="btn btn-secondary" onClick={() => signOut()} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>Вийти</button>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>👀 Перегляд (Read-Only)</span>
            <Link href="/login" className="btn">Увійти</Link>
          </div>
        )}
      </div>
    </nav>
  );
}
