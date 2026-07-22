import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCbState, processCentralBankTick } from "@/lib/cbEngine";

const db = prisma as any;

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureCbState();
    await processCentralBankTick();

    const cbState = await db.cbState.findUnique({ where: { id: "singleton" } });
    const systemState = await db.systemState.findUnique({ where: { id: "singleton" } });
    
    const interventions = await db.cbInterventionLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    const sanctions = await db.cbSanctionLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    const moneySupplyHistory = await db.moneySupplyStats.findMany({
      orderBy: { createdAt: 'desc' },
      take: 1
    });

    const latestMoneySupply = moneySupplyHistory[0] || { m0: 100000, m1: 150000, m2: 250000 };

    const stateBudget = await db.stateBudget.findUnique({ where: { id: "singleton" } });

    const cbReserveWorms = await db.worm.findMany({
      where: { ownerId: null, isForSale: false }
    });
    const cbWormsCount = cbReserveWorms.length;
    const cbWormsHashRate = cbReserveWorms.reduce((s: number, w: any) => s + (w.hashRate || 0), 0);

    return NextResponse.json({
      cbState,
      stateBudget,
      systemState,
      interventions,
      sanctions,
      moneySupply: latestMoneySupply,
      cbWormsCount,
      cbWormsHashRate
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка завантаження даних ЦБ" }, { status: 500 });
  }
}
