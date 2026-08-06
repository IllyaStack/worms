import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        coalition: { select: { id: true, name: true } },
        worms: { include: { equipment: true, sector: true } },
        bonds: true,
        loans: { include: { bank: { select: { name: true } } } },
        createdBanks: true,
        newspapers: { include: { articles: { where: { isDeleted: false } } } },
        presidentVotes: { include: { candidate: true } },
        decreeVotes: { include: { decree: true } },
        tradeOffersSent: { select: { id: true } },
        tradeOffersRecv: { select: { id: true } }
      }
    });

    if (!user) {
      return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });
    }

    // 1. Захоплені Землі / Сектори
    const userWormIds = new Set(user.worms.map(w => w.id));
    const capturedSectors = await prisma.sector.findMany({
      where: {
        OR: [
          { coalitionId: user.coalitionId },
          { garrison: { some: { id: { in: Array.from(userWormIds) } } } }
        ]
      },
      select: { id: true, code: true, name: true, type: true, fortressHp: true, treasuryBonus: true, miningBonusPct: true }
    });

    // 2. Армія користувача
    const totalAtk = user.worms.reduce((s, w) => s + (w.atk || 0), 0);
    const totalDef = user.worms.reduce((s, w) => s + (w.def || 0), 0);
    const totalSpeed = user.worms.reduce((s, w) => s + (w.speed || 0), 0);
    const totalWorms = user.worms.length;
    const avgHp = totalWorms > 0 ? Math.round(user.worms.reduce((s, w) => s + (w.hp ?? 100), 0) / totalWorms) : 100;

    // 3. Розрахунок Прибутку (Dirt / хв) працевлаштованих черв'яків
    const employedWormsCount = user.worms.filter(w => w.facilityId !== null).length;
    const stateBudget = await prisma.stateBudget.findUnique({ where: { id: "singleton" } });
    const miningTaxRate = (stateBudget?.dirtMiningTax ?? 2.0) / 100;

    let netEmployedMiningProfit = 0;
    user.worms.forEach((w) => {
      if (w.facilityId !== null) {
        const eqBonus = w.equipment ? w.equipment.bonusRate : 0;
        const gross = w.hashRate * (1 + eqBonus / 100);
        const wagePct = (w as any).wagePercent ?? 20.0;
        const wage = gross * (wagePct / 100);
        const tax = (gross - wage) * miningTaxRate;
        const net = Math.max(0, gross - wage - tax);
        netEmployedMiningProfit += net;
      }
    });

    const sectorMiningBonus = capturedSectors.reduce((s, sec) => s + (sec.miningBonusPct || 0), 0);
    const estimatedMiningProfit = Math.round(netEmployedMiningProfit * (1 + sectorMiningBonus / 100) * 10) / 10;

    // 4. Облігації
    const totalBondsCount = user.bonds.length;
    const totalBondsAmount = user.bonds.reduce((s, b) => s + b.amount, 0);

    // 5. Кредити
    const totalLoansCount = user.loans.length;
    const totalLoansAmount = user.loans.reduce((s, l) => s + l.amount, 0);

    // 6. Операції на біржі / Трейд
    const totalTradesCount = user.tradeOffersSent.length + user.tradeOffersRecv.length;

    // 7. Голосування
    const lastPresidentVote = user.presidentVotes[0]?.candidate ? {
      candidateName: user.presidentVotes[0].candidate.name,
      doctrineTitle: user.presidentVotes[0].candidate.doctrineTitle
    } : null;
    const totalDecreeVotesCount = user.decreeVotes.length;

    // 8. Власні Банки
    const createdBanksInfo = user.createdBanks.map(b => ({
      id: b.id,
      name: b.name,
      reserve: b.reserve,
      interestRate: b.interestRate,
      isActive: !b.isClosedByCB && !b.isBankrupt,
      isClosedByCB: b.isClosedByCB,
      isBankrupt: b.isBankrupt
    }));

    // 9. Власні Газети
    const newspapersInfo = user.newspapers.map(np => ({
      id: np.id,
      name: np.name || np.title || "Газета",
      articlesCount: np.articles.length,
      isClosed: np.isClosed,
      isOfficial: np.isOfficial
    }));

    // 10. Штрафи ЦБ / Блокування
    const isBanned = user.bannedUntil ? new Date(user.bannedUntil) > new Date() : false;
    const creditRatingCategory = user.creditScore >= 750 ? "AAA (Відмінний)" : user.creditScore >= 680 ? "A (Надійний)" : user.creditScore >= 600 ? "BBB (Середній)" : "D (Високий ризик / Санкції)";

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        balance: Math.round(user.balance),
        usdBalance: Math.round((user.usdBalance || 0) * 100) / 100,
        eurBalance: Math.round((user.eurBalance || 0) * 100) / 100,
        creditScore: user.creditScore,
        creditRatingCategory,
        isBanned,
        bannedUntil: user.bannedUntil,
        lastLoginAt: user.lastLoginAt,
        coalition: user.coalition,
        coalitionRole: user.coalitionRole
      },
      stats: {
        capturedSectors,
        capturedSectorsCount: capturedSectors.length,
        army: {
          totalWorms,
          employedWormsCount,
          totalAtk,
          totalDef,
          totalSpeed,
          avgHp
        },
        financials: {
          estimatedMiningProfit,
          bondsCount: totalBondsCount,
          bondsAmount: totalBondsAmount,
          loansCount: totalLoansCount,
          loansAmount: totalLoansAmount,
          tradesCount: totalTradesCount
        },
        voting: {
          lastPresidentVote,
          totalDecreeVotesCount
        },
        ownership: {
          banks: createdBanksInfo,
          newspapers: newspapersInfo
        }
      },
      worms: user.worms
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка завантаження профілю" }, { status: 500 });
  }
}
