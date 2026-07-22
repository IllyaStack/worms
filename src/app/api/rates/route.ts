import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { executeTickIfNeeded } from "@/lib/tickEngine";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // ⚡ Автоматичний тік кожні 15 секунд під час запиту курсів!
    await executeTickIfNeeded();

    const [state, cb] = await Promise.all([
      prisma.systemState.findUnique({ where: { id: "singleton" } }),
      prisma.centralBank.findUnique({ where: { id: "singleton" } })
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

    // Історія курсів
    let history = await prisma.rateHistory.findMany({
      orderBy: { createdAt: 'desc' },
      take: 120
    });

    if (history.length < 15) {
      const baseUsd = state?.usdRate ?? 40.0;
      const baseEur = state?.eurRate ?? 42.5;
      const now = Date.now();
      const synthetic = [];
      for (let i = 20; i >= 0; i--) {
        const time = new Date(now - i * 60 * 1000);
        const noise = Math.sin(i * 0.5) * 0.6;
        synthetic.push({
          id: `syn-${i}`,
          usdRate: Math.round((baseUsd + noise) * 100) / 100,
          eurRate: Math.round((baseEur + noise * 1.06) * 100) / 100,
          inflation: state?.inflationRate ?? 0,
          createdAt: time
        });
      }
      history = synthetic as any;
    } else {
      history = history.reverse();
    }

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
      keyRate: cb?.keyRate ?? 5.0,
      qeActive: cb?.qeActive ?? false,
      totalPrinted: cb?.totalPrinted ?? 0,
      reserveRatio: cb?.reserveRatio ?? 25,
      updatedAt: state?.updatedAt ?? new Date(),
      history
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
