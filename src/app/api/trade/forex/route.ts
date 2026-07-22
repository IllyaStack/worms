import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ensureCbState } from "@/lib/cbEngine";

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
    await ensureCbState();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, amount } = await req.json();
    const tradeAmount = Number(amount);

    if (!tradeAmount || tradeAmount <= 0) {
      return NextResponse.json({ message: "Введіть суму більше 0" }, { status: 400 });
    }

    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const stateBudget = await (prisma as any).stateBudget.findUnique({ where: { id: "singleton" } });

    const usdRate = state?.usdRate || 40.0;
    const eurRate = state?.eurRate || 42.5;
    const forexTaxRate = (stateBudget?.forexTax || 3.0) / 100;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });

    // 1. КУПІВЛЯ USD (Гравець купує USD за Dirt) -> USD виходить з ЗВР ЦБ, Dirt з митом іде в Бюджет
    if (action === "BUY_USD") {
      const grossCostDirt = Math.round(tradeAmount * usdRate * 100) / 100;
      const taxAmount = Math.round(grossCostDirt * forexTaxRate * 100) / 100;
      const netCostDirt = grossCostDirt + taxAmount;

      if (user.balance < netCostDirt) {
        return NextResponse.json({ message: `Недостатньо Dirt з урахуванням ${stateBudget?.forexTax || 3.0}% мита! Потрібно ${netCostDirt} Dirt.` }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: netCostDirt }, usdBalance: { increment: tradeAmount } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: Math.min(85.0, usdRate + (tradeAmount / 50000)) }
        }),
        (prisma as any).stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { increment: taxAmount } }
        }),
        (prisma as any).cbState.update({
          where: { id: "singleton" },
          data: { usdReserves: { increment: tradeAmount * 0.1 } } // Частина валюти осідає в ЗВР ЦБ
        })
      ]);

      return NextResponse.json({ message: `Успішно придбано $${tradeAmount} USD за ${netCostDirt} Dirt (включаючи мито ${taxAmount} Dirt)!` });
    }

    // 2. ПРОДАЖ USD (Гравець продає USD в ЗВР ЦБ за Dirt)
    if (action === "SELL_USD") {
      if (user.usdBalance < tradeAmount) {
        return NextResponse.json({ message: `Недостатньо USD на балансі!` }, { status: 400 });
      }

      const grossGetDirt = Math.round(tradeAmount * usdRate * 100) / 100;
      const taxAmount = Math.round(grossGetDirt * forexTaxRate * 100) / 100;
      const netGetDirt = Math.round((grossGetDirt - taxAmount) * 100) / 100;

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { usdBalance: { decrement: tradeAmount }, balance: { increment: netGetDirt } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: Math.max(25.0, usdRate - (tradeAmount / 50000)) }
        }),
        (prisma as any).stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { increment: taxAmount } }
        }),
        (prisma as any).cbState.update({
          where: { id: "singleton" },
          data: { usdReserves: { increment: tradeAmount } } // USD поповнює ЗВР ЦБ з нуля!
        })
      ]);

      return NextResponse.json({ message: `Успішно продано $${tradeAmount} USD у ЗВР ЦБ за ${netGetDirt} Dirt (мито ${taxAmount} Dirt)!` });
    }

    // 3. КУПІВЛЯ EUR
    if (action === "BUY_EUR") {
      const grossCostDirt = Math.round(tradeAmount * eurRate * 100) / 100;
      const taxAmount = Math.round(grossCostDirt * forexTaxRate * 100) / 100;
      const netCostDirt = grossCostDirt + taxAmount;

      if (user.balance < netCostDirt) {
        return NextResponse.json({ message: `Недостатньо Dirt з урахуванням ${stateBudget?.forexTax || 3.0}% мита! Потрібно ${netCostDirt} Dirt.` }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: netCostDirt }, eurBalance: { increment: tradeAmount } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: Math.min(90.0, eurRate + (tradeAmount / 50000)) }
        }),
        (prisma as any).stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { increment: taxAmount } }
        }),
        (prisma as any).cbState.update({
          where: { id: "singleton" },
          data: { eurReserves: { increment: tradeAmount * 0.1 } }
        })
      ]);

      return NextResponse.json({ message: `Успішно придбано €${tradeAmount} EUR за ${netCostDirt} Dirt!` });
    }

    // 4. ПРОДАЖ EUR
    if (action === "SELL_EUR") {
      if (user.eurBalance < tradeAmount) {
        return NextResponse.json({ message: `Недостатньо EUR на балансі!` }, { status: 400 });
      }

      const grossGetDirt = Math.round(tradeAmount * eurRate * 100) / 100;
      const taxAmount = Math.round(grossGetDirt * forexTaxRate * 100) / 100;
      const netGetDirt = Math.round((grossGetDirt - taxAmount) * 100) / 100;

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { eurBalance: { decrement: tradeAmount }, balance: { increment: netGetDirt } }
        }),
        prisma.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: Math.max(26.0, eurRate - (tradeAmount / 50000)) }
        }),
        (prisma as any).stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { increment: taxAmount } }
        }),
        (prisma as any).cbState.update({
          where: { id: "singleton" },
          data: { eurReserves: { increment: tradeAmount } } // EUR поповнює ЗВР ЦБ з нуля!
        })
      ]);

      return NextResponse.json({ message: `Успішно продано €${tradeAmount} EUR у ЗВР ЦБ за ${netGetDirt} Dirt!` });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка" }, { status: 500 });
  }
}
