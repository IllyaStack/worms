import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

const DEFAULT_SECTORS = [
  { code: "SEC-A1", name: "Золота Нора", type: "MINING", bonusText: "+20% виробіток Dirt", treasuryBonus: 50, miningBonusPct: 20, fortification: 100 },
  { code: "SEC-A2", name: "Кристалічний Форт", type: "DEFENSE", bonusText: "+50 до Захисту", treasuryBonus: 30, miningBonusPct: 10, fortification: 150 },
  { code: "SEC-A3", name: "Магматична Скарбниця", type: "TREASURY", bonusText: "+150 Dirt/хв в Казну", treasuryBonus: 150, miningBonusPct: 5, fortification: 120 },
  { code: "SEC-A4", name: "Атомний Окоп", type: "MILITARY", bonusText: "+30 до Атаки", treasuryBonus: 40, miningBonusPct: 5, fortification: 130 },

  { code: "SEC-B1", name: "Платинові Шахти", type: "MINING", bonusText: "+25% виробіток Dirt", treasuryBonus: 80, miningBonusPct: 25, fortification: 110 },
  { code: "SEC-B2", name: "Тіньовий Бункер", type: "DEFENSE", bonusText: "+60 до Захисту", treasuryBonus: 40, miningBonusPct: 10, fortification: 160 },
  { code: "SEC-B3", name: "Неоновий Оазис", type: "TREASURY", bonusText: "+200 Dirt/хв в Казну", treasuryBonus: 200, miningBonusPct: 10, fortification: 140 },
  { code: "SEC-B4", name: "Кібер Цитадель", type: "MILITARY", bonusText: "+40 до Атаки", treasuryBonus: 50, miningBonusPct: 10, fortification: 150 },

  { code: "SEC-C1", name: "База Попова", type: "TREASURY", bonusText: "+300 Dirt/хв в Казну", treasuryBonus: 300, miningBonusPct: 15, fortification: 200 },
  { code: "SEC-C2", name: "Глибинний Щит", type: "DEFENSE", bonusText: "+70 до Захисту", treasuryBonus: 60, miningBonusPct: 10, fortification: 170 },
  { code: "SEC-C3", name: "Алхімічний Бастіон", type: "MINING", bonusText: "+30% виробіток Dirt", treasuryBonus: 100, miningBonusPct: 30, fortification: 130 },
  { code: "SEC-C4", name: "Квантовий Полігон", type: "MILITARY", bonusText: "+50 до Атаки", treasuryBonus: 70, miningBonusPct: 10, fortification: 160 },

  { code: "SEC-D1", name: "Титановий Острів", type: "MINING", bonusText: "+35% виробіток Dirt", treasuryBonus: 120, miningBonusPct: 35, fortification: 140 },
  { code: "SEC-D2", name: "Стратегічний Редут", type: "DEFENSE", bonusText: "+80 до Захисту", treasuryBonus: 70, miningBonusPct: 10, fortification: 180 },
  { code: "SEC-D3", name: "Золотий Каньйон", type: "TREASURY", bonusText: "+250 Dirt/хв в Казну", treasuryBonus: 250, miningBonusPct: 15, fortification: 150 },
  { code: "SEC-D4", name: "Штурмова Вишка", type: "MILITARY", bonusText: "+60 до Атаки", treasuryBonus: 90, miningBonusPct: 10, fortification: 170 }
];

export async function GET() {
  try {
    let sectors = await prisma.sector.findMany({
      include: { coalition: { select: { id: true, name: true } }, stationedWorms: true },
      orderBy: { code: 'asc' }
    });

    // Сідінг 16 секторів при першому вході
    if (sectors.length === 0) {
      await prisma.sector.createMany({ data: DEFAULT_SECTORS });
      sectors = await prisma.sector.findMany({
        include: { coalition: { select: { id: true, name: true } }, stationedWorms: true },
        orderBy: { code: 'asc' }
      });
    }

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;
    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        include: { coalition: true, worms: true }
      });
    }

    return NextResponse.json({ sectors, user });
  } catch (error) {
    return NextResponse.json({ message: "Помилка завантаження Карти" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { sectorId, selectedWormIds } = await req.json();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { coalition: true }
    });

    if (!user || !user.coalitionId) {
      return NextResponse.json({ message: "Ви повинні перебувати у Коаліції для штурму Секторів!" }, { status: 400 });
    }

    const sector = await prisma.sector.findUnique({
      where: { id: sectorId },
      include: { stationedWorms: true, coalition: true }
    });

    if (!sector) return NextResponse.json({ message: "Сектор не знайдено" }, { status: 404 });
    if (sector.coalitionId === user.coalitionId) {
      return NextResponse.json({ message: "Цей Сектор вже належить вашій коаліції!" }, { status: 400 });
    }

    // Збираємо черв'яків для атаки
    const attackingWorms = await prisma.worm.findMany({
      where: { id: { in: selectedWormIds }, ownerId: userId }
    });

    if (attackingWorms.length === 0) {
      return NextResponse.json({ message: "Виберіть хоча б одного черв'яка для атаки!" }, { status: 400 });
    }

    // Обчислюємо Силу Атаки та Силу Захисту
    const attackForce = attackingWorms.reduce((s, w) => s + w.atk + (w.speed * 0.5) + (w.level * 5), 0);
    const defendingWormsDef = sector.stationedWorms.reduce((s, w) => s + w.def, 0);
    const defenseForce = sector.fortification + defendingWormsDef;

    if (attackForce >= defenseForce) {
      // ПЕРЕМОГА! Захоплення Сектора
      await prisma.sector.update({
        where: { id: sector.id },
        data: { coalitionId: user.coalitionId }
      });

      // Нагорода генералу атаки
      await prisma.user.update({
        where: { id: userId },
        data: { balance: { increment: 1000 } }
      });

      await prisma.news.create({
        data: {
          title: `⚔️ БИТВА ЗА СЕКТОР: "${sector.name}" Захоплено!`,
          content: `Коаліція "${user.coalition?.name || 'Коаліція'}" під проводом бійця ${user.username} розбила оборону та захопила Сектор ${sector.name}! (+1,000 Dirt генералу).`,
          category: "COALITION"
        }
      });

      return NextResponse.json({
        success: true,
        message: `⚔️ ПЕРЕМОГА! Коаліція "${user.coalition?.name || 'Коаліція'}" захопила Сектор ${sector.name}! (Сила Атаки: ${attackForce.toFixed(0)} vs Захист: ${defenseForce.toFixed(0)})`
      });
    } else {
      // ПОРАЗКА
      return NextResponse.json({
        success: false,
        message: `💥 ПОРАЗКА! Ворожа оборона вистояла. Сила Атаки: ${attackForce.toFixed(0)} vs Захист Сектора: ${defenseForce.toFixed(0)}. Підкачайте Армію в Академії!`
      });
    }
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка битви" }, { status: 500 });
  }
}
