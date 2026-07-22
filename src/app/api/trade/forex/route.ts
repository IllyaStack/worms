import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        select: { balance: true, usdBalance: true, eurBalance: true }
      });
    }

    return NextResponse.json({
      usdRate: state?.usdRate || 40.0,
      eurRate: state?.eurRate || 42.5,
      user
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, amount } = await req.json();
    const tradeAmount = Number(amount);

    if (!tradeAmount || tradeAmount <= 0) {
      return NextResponse.json({ message: "Введіть суму більше 0" }, { status: 400 });
    }

    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const usdRate = state?.usdRate || 40.0;
    const eurRate = state?.eurRate || 42.5;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });

    // 1. КУПІВЛЯ USD (Купівля доларів за Dirt)
    if (action === "BUY_USD") {
      const costDirt = Math.round(tradeAmount * usdRate * 100) / 100;
      if (user.balance < costDirt) {
        return NextResponse.json({ message: `Недостатньо Dirt! Потрібно ${costDirt} Dirt.` }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: costDirt }, usdBalance: { increment: tradeAmount } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: Math.min(85.0, usdRate + (tradeAmount / 50000)) } // Масова купівля USD піднімає курс USD
        })
      ]);

      return NextResponse.json({ message: `Успішно придбано $${tradeAmount} USD за ${costDirt} Dirt!` });
    }

    // 2. ПРОДАЖ USD (Продаж доларів за Dirt)
    if (action === "SELL_USD") {
      if (user.usdBalance < tradeAmount) {
        return NextResponse.json({ message: `Недостатньо USD на балансі!` }, { status: 400 });
      }

      const getDirt = Math.round(tradeAmount * usdRate * 100) / 100;

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { usdBalance: { decrement: tradeAmount }, balance: { increment: getDirt } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: Math.max(25.0, usdRate - (tradeAmount / 50000)) } // Продаж USD збиває курс USD (зміцнює Dirt)
        })
      ]);

      return NextResponse.json({ message: `Успішно продано $${tradeAmount} USD за ${getDirt} Dirt!` });
    }

    // 3. КУПІВЛЯ EUR
    if (action === "BUY_EUR") {
      const costDirt = Math.round(tradeAmount * eurRate * 100) / 100;
      if (user.balance < costDirt) {
        return NextResponse.json({ message: `Недостатньо Dirt! Потрібно ${costDirt} Dirt.` }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: costDirt }, eurBalance: { increment: tradeAmount } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: Math.min(90.0, eurRate + (tradeAmount / 50000)) }
        })
      ]);

      return NextResponse.json({ message: `Успішно придбано €${tradeAmount} EUR за ${costDirt} Dirt!` });
    }

    // 4. ПРОДАЖ EUR
    if (action === "SELL_EUR") {
      if (user.eurBalance < tradeAmount) {
        return NextResponse.json({ message: `Недостатньо EUR на балансі!` }, { status: 400 });
      }

      const getDirt = Math.round(tradeAmount * eurRate * 100) / 100;

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { eurBalance: { decrement: tradeAmount }, balance: { increment: getDirt } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: Math.max(26.0, eurRate - (tradeAmount / 50000)) }
        })
      ]);

      return NextResponse.json({ message: `Успішно продано €${tradeAmount} EUR за ${getDirt} Dirt!` });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка" }, { status: 500 });
  }
}
