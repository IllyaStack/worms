"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 6;

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch("/api/users");
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const totalPages = Math.ceil(users.length / usersPerPage) || 1;
  const paginatedUsers = users.slice((currentPage - 1) * usersPerPage, currentPage * usersPerPage);

  return (
    <div className="container">
      <h2>🏆 Гравці Світу Черв'яків</h2>
      <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>Список усіх зареєстрованих підприємців та землевласників.</p>

      {loading ? (
        <div style={{ textAlign: 'center', marginTop: '3rem' }}>Завантаження гравців...</div>
      ) : (
        <>
          <div className="grid">
            {paginatedUsers.map((user) => (
              <div key={user.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <h3 style={{ margin: 0, color: 'var(--primary)' }}>👤 {user.username}</h3>
                <p>Баланс: <b className="text-gradient">{Math.floor(user.balance)} Dirt</b></p>
                <p>Черв'яків у власності: <b>{user._count?.worms || user.worms?.length || 0} осіб</b></p>
                <Link href={`/users/${user.id}`} className="btn" style={{ display: 'inline-block', marginTop: 'auto', textAlign: 'center' }}>
                  Переглянути Профіль
                </Link>
              </div>
            ))}
          </div>

          {/* Пагінація */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2.5rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                ◀ Попередня
              </button>
              
              <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--primary)' }}>
                Сторінка {currentPage} з {totalPages}
              </span>

              <button
                className="btn btn-secondary"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Наступна ▶
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
