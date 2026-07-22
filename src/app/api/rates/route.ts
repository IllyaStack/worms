import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeTickIfNeeded } from "@/lib/tickEngine";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // ⚡ Автоматичний тік кожні 15 секунд під час запиту курсів!
    await executeTickIfNeeded();

    const [state, cb, cbState, stateBudget] = await Promise.all([
      prisma.systemState.findUnique({ where: { id: "singleton" } }),
      prisma.centralBank.findUnique({ where: { id: "singleton" } }),
      (prisma as any).cbState.findUnique({ where: { id: "singleton" } }),
      (prisma as any).stateBudget.findUnique({ where: { id: "singleton" } })
    ]);

    const usdRate = state?.usdRate ?? 40.0;
    const eurRate = state?.eurRate ?? 42.5;
    const prevUsdRate = state?.prevUsdRate ?? 40.0;
    const inflationRate = state?.inflationRate ?? 0.0;
    const moneySupply = state?.moneySupply ?? 0;
    const currencyName = state?.currencyName ?? "Dirt";
    const currencyVersion = state?.currencyVersion ?? 1;

    const trend = usdRate - prevUsdRate;
    const trendPct = prevUsdRate > 0 ? ((usdRate - prevUsdRate) / prevUsdRate) * 100 : 0;
    const synchronizedKeyRate = cbState?.keyRate ?? cb?.keyRate ?? 7.5;

    return NextResponse.json({
      usdRate,
      eurRate,
      prevUsdRate,
      inflationRate,
      moneySupply,
      currencyName,
      currencyVersion,
      trend,
      trendPct,
      dirtInUsd: 1 / usdRate,
      dirtInEur: 1 / eurRate,
      keyRate: synchronizedKeyRate,
      cbState,
      stateBudget,
      qeActive: cb?.qeActive ?? false,
      totalPrinted: cb?.totalPrinted ?? 0,
      reserveRatio: cbState?.rrrPercentage ?? cb?.reserveRatio ?? 10,
      updatedAt: state?.updatedAt ?? new Date(),
      history
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
