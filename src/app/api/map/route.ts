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
      include: {
        coalition: { select: { id: true, name: true } },
        garrison: { include: { owner: { select: { username: true } } } }
      },
      orderBy: { code: 'asc' }
    });

    if (sectors.length === 0) {
      await prisma.sector.createMany({ data: DEFAULT_SECTORS });
      sectors = await prisma.sector.findMany({
        include: {
          coalition: { select: { id: true, name: true } },
          garrison: { include: { owner: { select: { username: true } } } }
        },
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

    const body = await req.json();
    const { action, sectorId, wormId, selectedWormIds } = body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { coalition: true }
    });

    if (!user) return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });

    // 1. ЗАКРІПЛЕННЯ ЧЕРВ'ЯКА ЗА СЕКТОРОМ ДЛЯ ПОСИЛЕННЯ
    if (action === "STATION_WORM") {
      const worm = await prisma.worm.findUnique({ where: { id: wormId } });
      if (!worm || worm.ownerId !== userId) {
        return NextResponse.json({ message: "Це не ваш черв'як!" }, { status: 400 });
      }

      const sector = await prisma.sector.findUnique({ where: { id: sectorId } });
      if (!sector || sector.coalitionId !== user.coalitionId) {
        return NextResponse.json({ message: "Ви можете закріпити черв'яка лише за Сектором вашої коаліції!" }, { status: 400 });
      }

      await prisma.worm.update({
        where: { id: wormId },
        data: { stationedSectorId: sectorId }
      });

      return NextResponse.json({
        success: true,
        message: `🛡️ Черв'яка "${worm.name}" закріплено за Сектором ${sector.name}! Захист сектору +${worm.def}, Атака +${worm.atk}.`
      });
    }

    // 2. ВІДДІЛЕННЯ ЧЕРВ'ЯКА ВІД СЕКТОРА
    if (action === "UNSTATION_WORM") {
      const worm = await prisma.worm.findUnique({ where: { id: wormId } });
      if (!worm || worm.ownerId !== userId) {
        return NextResponse.json({ message: "Це не ваш черв'як!" }, { status: 400 });
      }

      await prisma.worm.update({
        where: { id: wormId },
        data: { stationedSectorId: null }
      });

      return NextResponse.json({
        success: true,
        message: `🔓 Черв'яка "${worm.name}" повернуто з гарнізону сектору.`
      });
    }

    // 3. ШТУРМ / АТАКА СЕКТОРА
    if (!user.coalitionId) {
      return NextResponse.json({ message: "Ви повинні перебувати у Коаліції для штурму Секторів!" }, { status: 400 });
    }

    const sector = await prisma.sector.findUnique({
      where: { id: sectorId },
      include: { garrison: true, coalition: true }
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

    // Обчислюємо Силу Атаки та Силу Захисту Сектору з урахуванням гарнізону!
    const attackForce = attackingWorms.reduce((s, w) => s + (w.atk || 0) + ((w.speed || 0) * 0.5) + (w.level * 5), 0);
    const defendingWormsDef = (sector.garrison || []).reduce((s, w) => s + ((w.hp ?? 100) >= 30 ? (w.def || 0) : 0), 0);
    const defenseForce = (sector.fortressHp || 1000) + defendingWormsDef;

    if (attackForce >= defenseForce) {
      // 🏆 ПЕРЕМОГА! Захоплення Сектора
      await prisma.sector.update({
        where: { id: sector.id },
        data: { coalitionId: user.coalitionId }
      });

      // 🪱 ЗАХОПЛЕННЯ ТА ТРАВМУВАННЯ ВОРОЖИХ ЧЕРВ'ЯКІВ!
      // Захисники сектору переходять до переможця, але з 10 HP (поранені, не можуть майнити до HP >= 30)
      const capturedWormsCount = (sector.garrison || []).length;
      if (capturedWormsCount > 0) {
        for (const defenderWorm of sector.garrison || []) {
          await prisma.worm.update({
            where: { id: defenderWorm.id },
            data: {
              ownerId: userId, // Перехід у власність завойовника!
              hp: 10,          // Тяжке поранення (10 HP out of 100)
              stationedSectorId: sector.id
            }
          });
        }
      }

      // Нагорода генералу атаки
      await prisma.user.update({
        where: { id: userId },
        data: { balance: { increment: 1000 } }
      });

      await prisma.news.create({
        data: {
          title: `⚔️ БИТВА ЗА СЕКТОР: "${sector.name}" Захоплено!`,
          content: `Коаліція "${user.coalition?.name || 'Коаліція'}" під проводом бійця ${user.username} розбила оборону та захопила Сектор ${sector.name}! Захоплено ${capturedWormsCount} ворожих черв'яків з пораненням 10 HP. (+1,000 Dirt генералу).`,
          category: "COALITION"
        }
      });

      return NextResponse.json({
        success: true,
        message: `⚔️ ПЕРЕМОГА! Коаліція "${user.coalition?.name || 'Коаліція'}" захопила Сектор ${sector.name}! Захоплено ${capturedWormsCount} черв'яків ворога (HP знижено до 10 HP, відновлення +5 HP/хв). (Атака: ${attackForce.toFixed(0)} vs Захист: ${defenseForce.toFixed(0)})`
      });
    } else {
      // 💥 ПОРАЗКА: Черв'яки атаки зазнають шкоди (HP -15)
      for (const w of attackingWorms) {
        await prisma.worm.update({
          where: { id: w.id },
          data: { hp: Math.max(1, (w.hp ?? 100) - 15) }
        });
      }

      return NextResponse.json({
        success: false,
        message: `💥 ПОРАЗКА! Ворожа оборона вистояла. Ваші бійці зазнали шкоди (-15 HP). Сила Атаки: ${attackForce.toFixed(0)} vs Захист Сектора: ${defenseForce.toFixed(0)}.`
      });
    }
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка битви" }, { status: 500 });
  }
}
