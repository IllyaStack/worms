import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

function calculateBankRating(bank: any): { rating: string; riskLevel: string; badgeColor: string } {
  if (bank.isBankrupt || bank.isClosedByCB) return { rating: "D", riskLevel: "ДЕФОЛТ / БАНКРУТ", badgeColor: "#ff0055" };
  if (bank.reserve > 50000) return { rating: "AAA", riskLevel: "МІНІМАЛЬНИЙ РИЗИК", badgeColor: "#00ffaa" };
  if (bank.reserve > 25000) return { rating: "AA", riskLevel: "ДУЖЕ НИЗЬКИЙ РИЗИК", badgeColor: "#00d4ff" };
  if (bank.reserve > 10000) return { rating: "A", riskLevel: "ПОМІРНИЙ РИЗИК", badgeColor: "#ffb000" };
  if (bank.reserve > 3000) return { rating: "BBB", riskLevel: "ПІДВИЩЕНИЙ РИЗИК", badgeColor: "#ff6600" };
  return { rating: "CCC", riskLevel: "КРИТИЧНИЙ РИЗИК (ПОГРОЗА БАНКРУТСТВА)", badgeColor: "#ff0055" };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const [banks, state, cb, sectors, topWorms] = await Promise.all([
      prisma.bank.findMany({ include: { owner: { select: { username: true } }, loans: true } }),
      prisma.systemState.findUnique({ where: { id: "singleton" } }),
      prisma.centralBank.findUnique({ where: { id: "singleton" } }),
      prisma.sector.findMany({ include: { garrison: true, coalition: true } }),
      prisma.worm.findMany({ where: { isForSale: true }, take: 30, orderBy: { price: 'desc' } })
    ]);

    // Розрахунок рейтингів банків
    const bankRatings = banks.map(b => ({
      ...b,
      analysis: calculateBankRating(b)
    }));

    // Фінансові індекси
    const avgWormPrice = topWorms.length > 0 ? topWorms.reduce((s, w) => s + (w.price || 150), 0) / topWorms.length : 450;
    const wix30Index = Math.round(avgWormPrice * 1.5);
    const lviLandIndex = Math.round(sectors.reduce((s, sec) => s + (sec.fortressHp || 1000) * 1.5 + ((sec.treasuryBonus || 100) * 20), 0) / (sectors.length || 1));

    // Прогнозування (AI Forecasts)
    const inflation = state?.inflationRate || 0;
    const usdRate = state?.usdRate || 40.0;
    const forecast = {
      usdTrend: inflation > 3.0 ? "UP" : inflation < -1.0 ? "DOWN" : "STABLE",
      usdForecastPrice: Math.round((usdRate + (inflation > 3.0 ? 4.5 : inflation < -1.0 ? -3.0 : 0.5)) * 100) / 100,
      keyRateForecast: inflation > 3.0 ? Math.min(20.0, (cb?.keyRate || 5.0) + 1.5) : (cb?.keyRate || 5.0),
      riskIndexText: inflation > 5.0 ? "🔴 ВИСОКИЙ ІНФЛЯЦІЙНИЙ РИЗИК" : inflation > 2.0 ? "🟡 ПОМІРНИЙ РИЗИК" : "🟢 СТАБІЛЬНИЙ КЛІМАТ"
    };

    // Оцінка секторів (Feasibility Study)
    const sectorStudies = sectors.map(sec => {
      const garrisonDef = (sec.garrison || []).reduce((s: number, w: any) => s + (w.def || 0), 0);
      const totalDef = (sec.fortressHp || 1000) + garrisonDef;
      const attackRiskScore = totalDef > 300 ? "НИЗЬКА (ФОРТЕЦЯ)" : totalDef > 150 ? "СЕРЕДНЯ" : "ВИСОКА (ВРАЗЛИВИЙ)";
      const roiEstimate = Math.round((sec.treasuryBonus || 100) * 60 + (sec.miningBonusPct || 5.0) * 200);

      return {
        id: sec.id,
        code: sec.code,
        name: sec.name,
        totalDefense: totalDef,
        attackRiskScore,
        roiEstimate,
        ownerCoalition: sec.coalition?.name || "Без господаря"
      };
    });

    let user = null;
    let userPolicies: any[] = [];
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, balance: true, usdBalance: true, eurBalance: true, creditScore: true }
      });
      userPolicies = await prisma.insurancePolicy.findMany({
        where: { userId },
        include: { sector: true }
      });
    }

    return NextResponse.json({
      user,
      bankRatings,
      wix30Index,
      lviLandIndex,
      forecast,
      sectorStudies,
      userPolicies
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Не авторизовано" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, sectorId } = await req.json();

    if (action === "BUY_SECTOR_INSURANCE") {
      const sector = await prisma.sector.findUnique({ where: { id: sectorId } });
      if (!sector) return NextResponse.json({ message: "Сектор не знайдено" }, { status: 404 });

      const premium = 1000; // Ціна страховки сектору: 1,000 Dirt
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < premium) {
        return NextResponse.json({ message: `Недостатньо Dirt! Потрібно ${premium} Dirt.` }, { status: 400 });
      }

      const policy = await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: premium } }
        });

        return await tx.insurancePolicy.create({
          data: {
            userId,
            sectorId,
            coverageAmt: 5000,
            premiumPaid: premium,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000) // Поліс діє 1 годину
          }
        });
      });

      return NextResponse.json({
        success: true,
        message: `🛡️ Страховий поліс гарнізону для Сектора ${sector.name} успішно оформлено! (Покриття: 5,000 Dirt).`
      });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка" }, { status: 500 });
  }
}
