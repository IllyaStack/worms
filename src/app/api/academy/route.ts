import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

const TRAINING_COSTS: Record<string, { cost: number; atk: number; def: number; speed: number; name: string }> = {
  ATTACKER: { cost: 2000, atk: 35, def: 10, speed: 15, name: "⚔️ Штурмовик" },
  DEFENDER: { cost: 2000, atk: 10, def: 40, speed: 10, name: "🛡️ Бункерник" },
  SCOUT: { cost: 2500, atk: 20, def: 20, speed: 35, name: "⚡ Розвідник" },
  MINER: { cost: 500, atk: 0, def: 0, speed: 0, name: "⛏️ Шахтар" }
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const worms = await prisma.worm.findMany({
      where: { ownerId: userId },
      include: { equipment: true, stationedSector: true }
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { balance: true }
    });

    return NextResponse.json({ worms, balance: user?.balance ?? 0, costs: TRAINING_COSTS });
  } catch (error) {
    return NextResponse.json({ message: "Помилка Академії" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { wormId, targetRole } = await req.json();
    const config = TRAINING_COSTS[targetRole];
    if (!config) return NextResponse.json({ message: "Невідома військова роль" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.balance < config.cost) {
      return NextResponse.json({ message: `Недостатньо Dirt (потрібно ${config.cost} Dirt)` }, { status: 400 });
    }

    const worm = await prisma.worm.findFirst({ where: { id: wormId, ownerId: userId } });
    if (!worm) return NextResponse.json({ message: "Черв'яка не знайдено" }, { status: 404 });

    // Списуємо кошти та піднімаємо характеристики в Академії
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { balance: { decrement: config.cost } }
      }),
      prisma.worm.update({
        where: { id: wormId },
        data: {
          role: targetRole,
          atk: config.atk + (worm.level * 2),
          def: config.def + (worm.level * 2),
          speed: config.speed + worm.level
        }
      })
    ]);

    return NextResponse.json({ message: `Успішно навчено черв'яка "${worm.name}" на роль ${config.name}!` });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка тренування" }, { status: 500 });
  }
}
