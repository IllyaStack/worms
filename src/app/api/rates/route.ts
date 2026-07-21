import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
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

    // Trend: positive = inflation (Dirt weakening), negative = deflation
    const trend = usdRate - prevUsdRate;
    const trendPct = prevUsdRate > 0 ? ((usdRate - prevUsdRate) / prevUsdRate) * 100 : 0;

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
      updatedAt: state?.updatedAt ?? new Date()
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
