import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const coalitions = await prisma.coalition.findMany({
      include: {
        members: {
          include: {
            worms: {
              include: { equipment: true },
              orderBy: { hashRate: 'desc' }
            }
          }
        }
      }
    });

    const result = coalitions.map(c => {
      const totalPower = c.members.reduce((acc, m) => {
        return acc + m.worms.reduce((wAcc, w) => wAcc + w.hashRate + (w.equipment ? w.equipment.bonusRate : 0), 0);
      }, 0);

      let strongestWorm: any = null;
      c.members.forEach(m => {
        if (m.worms.length > 0) {
          const topWorm = m.worms[0];
          if (!strongestWorm || topWorm.hashRate > strongestWorm.hashRate) {
            strongestWorm = { ...topWorm, ownerName: m.username };
          }
        }
      });

      return {
        id: c.id,
        name: c.name,
        description: c.description,
        treasury: c.treasury,
        memberCount: c.members.length,
        totalPower: Math.round(totalPower * 10) / 10,
        strongestWorm,
        members: c.members.map(m => ({ id: m.id, username: m.username }))
      };
    });

    result.sort((a, b) => b.totalPower - a.totalPower);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, name, description, coalitionId, depositAmount } = await req.json();

    if (action === "CREATE") {
      if (!name || name.trim().length < 3) {
        return NextResponse.json({ message: "Назва коаліції має бути від 3 символів" }, { status: 400 });
      }

      const existing = await prisma.coalition.findUnique({ where: { name } });
      if (existing) return NextResponse.json({ message: "Коаліція з такою назвою вже існує" }, { status: 400 });

      const coalition = await prisma.coalition.create({
        data: {
          name,
          description,
          leaderId: userId,
          members: { connect: { id: userId } }
        }
      });

      await prisma.user.update({
        where: { id: userId },
        data: { coalitionId: coalition.id }
      });

      await prisma.news.create({
        data: {
          title: `🛡️ Створено нову Коаліцію: ${name}!`,
          content: `Лідер ${session.user.name} заснував коаліцію '${name}'. Гравці можуть приєднуватися для отримання пільг!`,
          category: "COALITION"
        }
      });

      return NextResponse.json(coalition);
    }

    if (action === "JOIN") {
      const coalition = await prisma.coalition.findUnique({ where: { id: coalitionId } });
      if (!coalition) return NextResponse.json({ message: "Коаліцію не знайдено" }, { status: 400 });

      await prisma.user.update({
        where: { id: userId },
        data: { coalitionId }
      });

      return NextResponse.json({ message: "Ви успішно приєдналися до коаліції!" });
    }

    if (action === "DEPOSIT") {
      const amount = Number(depositAmount);
      if (!amount || amount <= 0) return NextResponse.json({ message: "Невірна сума" }, { status: 400 });

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < amount || !user.coalitionId) {
        return NextResponse.json({ message: "Недостатньо коштів або ви не в коаліції" }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { balance: { decrement: amount } } }),
        prisma.coalition.update({ where: { id: user.coalitionId }, data: { treasury: { increment: amount } } })
      ]);

      return NextResponse.json({ message: "Казну коаліції поповнено!" });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
