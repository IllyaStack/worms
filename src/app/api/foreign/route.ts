import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const economies = await prisma.foreignEconomy.findMany({
      include: {
        contracts: {
          where: { isCompleted: false },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;
    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        include: { worms: true }
      });
    }

    return NextResponse.json({ economies, user });
  } catch (error) {
    return NextResponse.json({ message: "Error loading foreign economies" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { contractId } = await req.json();

    const contract = await prisma.exportContract.findUnique({
      where: { id: contractId },
      include: { foreign: true }
    });

    if (!contract || contract.isCompleted) {
      return NextResponse.json({ message: "Контракт не знайдено або вже виконано!" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { worms: true }
    });

    if (!user) return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });

    // Перевірка 1: Наявність необхідної кількості Dirt
    if (contract.requiredDirt > 0 && user.balance < contract.requiredDirt) {
      return NextResponse.json({ message: `Вам не вистачає ${contract.requiredDirt - user.balance} Dirt для виконання цього контракту!` }, { status: 400 });
    }

    // Перевірка 2: Наявність необхідних черв'яків за роллю
    let suitableWorms: any[] = [];
    if (contract.requiredWormsCount > 0) {
      suitableWorms = user.worms.filter(w => !contract.requiredRole || w.role === contract.requiredRole);
      if (suitableWorms.length < contract.requiredWormsCount) {
        return NextResponse.json({ message: `Потрібно ${contract.requiredWormsCount} черв'яків ролі ${contract.requiredRole || 'будь-якої'}! (У вас: ${suitableWorms.length})` }, { status: 400 });
      }
    }

    // Виконання контракту
    await prisma.$transaction(async (tx) => {
      // 1. Списання Dirt
      if (contract.requiredDirt > 0) {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: contract.requiredDirt } }
        });
      }

      // 2. Передача черв'яків іноземній державі (ownerId = null, isForSale = false)
      if (contract.requiredWormsCount > 0) {
        const wormsToHandOver = suitableWorms.slice(0, contract.requiredWormsCount);
        for (const w of wormsToHandOver) {
          await tx.worm.update({
            where: { id: w.id },
            data: { ownerId: null, isForSale: false, stationedSectorId: null }
          });
        }
      }

      // 3. Виплата нагороди в іноземній валюті
      if (contract.rewardCurrency === "USD") {
        await tx.user.update({
          where: { id: userId },
          data: { usdBalance: { increment: contract.rewardAmount } }
        });
      } else {
        await tx.user.update({
          where: { id: userId },
          data: { eurBalance: { increment: contract.rewardAmount } }
        });
      }

      // 4. Позначка контракту як виконаного
      await tx.exportContract.update({
        where: { id: contract.id },
        data: { isCompleted: true, completedByUserId: userId }
      });

      // 5. Експорт зміцнює Dirt (знижує курс іноземної валюти на 1%)
      const state = await tx.systemState.findUnique({ where: { id: "singleton" } });
      if (state) {
        if (contract.rewardCurrency === "USD") {
          await tx.systemState.update({
            where: { id: "singleton" },
            data: { usdRate: Math.max(25.0, state.usdRate * 0.985) }
          });
        } else {
          await tx.systemState.update({
            where: { id: "singleton" },
            data: { eurRate: Math.max(26.0, state.eurRate * 0.985) }
          });
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: `🎉 Експортний контракт "${contract.title}" успішно виконано! Ви отримали +${contract.rewardAmount} ${contract.rewardCurrency}!`
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка виконання контракту" }, { status: 500 });
  }
}
