import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    select: { id: true, username: true, balance: true, _count: { select: { worms: true } } }
  });

  return (
    <div className="container">
      <h2>Гравці</h2>
      <div className="grid" style={{ marginTop: '2rem' }}>
        {users.map(user => (
          <div key={user.id} className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3>{user.username}</h3>
            <p>Баланс: {user.balance.toFixed(0)} Dirt</p>
            <p>Черв'яків: {user._count.worms}</p>
            <Link href={`/users/${user.id}`} className="btn" style={{ display: 'inline-block', marginTop: '1rem' }}>
              Профіль
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
