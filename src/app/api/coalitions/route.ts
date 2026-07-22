import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const coalitions = await (prisma as any).coalition.findMany({
      include: {
        sectors: true,
        members: {
          include: {
            worms: {
              include: { equipment: true },
              orderBy: { hashRate: 'desc' }
            },
            createdBanks: true,
            newspapers: true
          }
        },
        requests: true
      }
    });

    const myRequests = userId
      ? await prisma.coalitionRequest.findMany({
          where: { userId, status: "PENDING" },
          select: { coalitionId: true }
        })
      : [];
    const requestedCoalitionIds = new Set(myRequests.map(r => r.coalitionId));

    const result = coalitions.map((c: any) => {
      const members = c.members || [];
      const sectors = c.sectors || [];

      let totalPower = 0;
      let totalArmyAtk = 0;
      let totalArmyDef = 0;
      let totalWormsCount = 0;
      let totalPlayerMoney = 0;
      let banksList: any[] = [];
      let newspapersList: any[] = [];
      let strongestWorm: any = null;

      members.forEach((m: any) => {
        totalPlayerMoney += (m.balance || 0) + ((m.usdBalance || 0) * 40.0) + ((m.eurBalance || 0) * 42.5);
        if (m.createdBanks) banksList.push(...m.createdBanks.map((b: any) => ({ id: b.id, name: b.name, ownerName: m.username, isClosed: b.isClosedByCB })));
        if (m.newspapers) newspapersList.push(...m.newspapers.map((n: any) => ({ id: n.id, name: n.name || n.title, ownerName: m.username })));

        (m.worms || []).forEach((w: any) => {
          totalWormsCount++;
          totalPower += w.hashRate + (w.equipment ? w.equipment.bonusRate : 0);
          totalArmyAtk += (w.atk || 0);
          totalArmyDef += (w.def || 0);

          if (!strongestWorm || w.hashRate > strongestWorm.hashRate) {
            strongestWorm = { ...w, ownerName: m.username };
          }
        });
      });

      return {
        id: c.id,
        name: c.name,
        description: c.description,
        treasury: Math.round(c.treasury),
        lobbyingPower: Math.round(c.lobbyingPower || 0),
        leaderId: c.leaderId,
        leaderName: c.leader?.username || "Невідомий",
        memberCount: members.length,
        totalPower: Math.round(totalPower * 10) / 10,
        totalArmyAtk: Math.round(totalArmyAtk),
        totalArmyDef: Math.round(totalArmyDef),
        totalWormsCount,
        totalPlayerMoney: Math.round(totalPlayerMoney),
        sectorsCount: sectors.length,
        sectorsList: sectors.map((s: any) => ({ id: s.id, code: s.code, name: s.name })),
        banksCount: banksList.length,
        banksList,
        newspapersCount: newspapersList.length,
        newspapersList,
        strongestWorm,
        members: members.map((m: any) => ({ id: m.id, username: m.username })),
        pendingRequests: (c.requests || []).map((r: any) => ({ id: r.id, userId: r.userId, username: r.user?.username })),
        hasRequested: requestedCoalitionIds.has(c.id)
      };
    });

    result.sort((a: any, b: any) => b.totalPower - a.totalPower);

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

    const { action, name, description, coalitionId, requestId, targetUserId, depositAmount } = await req.json();

    // 1. Створення Коаліції
    if (action === "CREATE") {
      if (!name || name.trim().length < 3) {
        return NextResponse.json({ message: "Назва коаліції має бути від 3 символів" }, { status: 400 });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user?.coalitionId) {
        return NextResponse.json({ message: "Ви вже перебуваєте у коаліції! Спочатку покиньте її." }, { status: 400 });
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
          content: `Лідер ${session.user.name} заснував коаліцію '${name}'. Подавайте запити на вступ!`,
          category: "COALITION"
        }
      });

      return NextResponse.json(coalition);
    }

    // 2. Подання запиту на вступ
    if (action === "REQUEST_JOIN") {
      const coalition = await prisma.coalition.findUnique({ where: { id: coalitionId } });
      if (!coalition) return NextResponse.json({ message: "Коаліцію не знайдено" }, { status: 400 });

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user?.coalitionId) {
        return NextResponse.json({ message: "Ви вже у коаліції!" }, { status: 400 });
      }

      // Перевіряємо чи є вже PENDING запит
      const existingReq = await prisma.coalitionRequest.findFirst({
        where: { coalitionId, userId }
      });

      if (existingReq && existingReq.status === "PENDING") {
        return NextResponse.json({ message: "Ви вже надіслали запит до цієї коаліції!" }, { status: 400 });
      }

      if (existingReq) {
        await prisma.coalitionRequest.update({
          where: { id: existingReq.id },
          data: { status: "PENDING" }
        });
      } else {
        await prisma.coalitionRequest.create({
          data: { coalitionId, userId, status: "PENDING" }
        });
      }

      return NextResponse.json({ message: "Запит на вступ успішно надіслано лідеру коаліції!" });
    }

    // 3. Прийняти/відхилити запит (тільки лідер коаліції!)
    if (action === "ACCEPT_REQUEST" || action === "REJECT_REQUEST") {
      const request = await (prisma as any).coalitionRequest.findUnique({
        where: { id: requestId },
        include: { coalition: true }
      });

      if (!request) return NextResponse.json({ message: "Запит не знайдено" }, { status: 400 });

      // Перевірка лідера
      if (request.coalition.leaderId !== userId) {
        return NextResponse.json({ message: "Лише лідер коаліції може приймати або відхиляти запити!" }, { status: 403 });
      }

      if (action === "ACCEPT_REQUEST") {
        await prisma.$transaction([
          prisma.user.update({
            where: { id: request.userId },
            data: { coalitionId: request.coalitionId }
          }),
          prisma.coalitionRequest.update({
            where: { id: requestId },
            data: { status: "ACCEPTED" }
          })
        ]);
        return NextResponse.json({ message: "Гравець приєднаний до коаліції!" });
      } else {
        await prisma.coalitionRequest.update({
          where: { id: requestId },
          data: { status: "REJECTED" }
        });
        return NextResponse.json({ message: "Запит відхилено." });
      }
    }

    // 4. Покинути коаліцію
    if (action === "LEAVE") {
      const user = await prisma.user.findUnique({ where: { id: userId }, include: { coalition: true } });
      if (!user?.coalitionId) return NextResponse.json({ message: "Ви не в коаліції" }, { status: 400 });

      if (user.coalition?.leaderId === userId) {
        return NextResponse.json({ message: "Лідер не може просто покинути коаліцію! Передайте лідерство або розпустіть її." }, { status: 400 });
      }

      await prisma.user.update({
        where: { id: userId },
        data: { coalitionId: null }
      });

      return NextResponse.json({ message: "Ви успішно покинули коаліцію." });
    }

    // 5. Виключити члена (тільки лідер)
    if (action === "KICK") {
      const user = await prisma.user.findUnique({ where: { id: userId }, include: { coalition: true } });
      if (!user?.coalitionId || user.coalition?.leaderId !== userId) {
        return NextResponse.json({ message: "Лише лідер коаліції може виключати учасників!" }, { status: 403 });
      }

      if (targetUserId === userId) {
        return NextResponse.json({ message: "Лідер не може виключити сам себе!" }, { status: 400 });
      }

      await prisma.user.update({
        where: { id: targetUserId },
        data: { coalitionId: null }
      });

      return NextResponse.json({ message: "Учасника виключено з коаліції." });
    }

    // 6. Поповнення казни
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
