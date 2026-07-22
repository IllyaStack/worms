import { prisma } from "@/lib/prisma";

const db = prisma as any;

export async function ensureCbState() {
  await db.cbState.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      usdReserves: 500000,
      eurReserves: 400000,
      goldReserves: 1000000,
      keyRate: 7.5,
      targetInflation: 2.0,
      rrrPercentage: 10.0,
      totalInterventionsVolume: 0
    }
  });
}

export async function processCentralBankTick() {
  try {
    await ensureCbState();
    const cb = await db.cbState.findUnique({ where: { id: "singleton" } });
    const system = await db.systemState.findUnique({ where: { id: "singleton" } });
    if (!cb || !system) return;

    const inflation = system.inflationRate || 0.0;
    const targetInflation = cb.targetInflation || 2.0;

    // 1. 📈 РОЗРАХУНОК ОБЛІКОВОЇ СТАВКИ ЗА ПРАВИЛОМ ТЕЙЛОРА (Taylor Rule)
    // KeyRate = Base (5.0%) + 1.5 * (Inflation - Target)
    const baseRate = 5.0;
    const inflationGap = inflation - targetInflation;
    const calculatedKeyRate = Math.min(25.0, Math.max(1.0, Math.round((baseRate + 1.5 * inflationGap) * 10) / 10));

    if (Math.abs(cb.keyRate - calculatedKeyRate) >= 0.5) {
      await db.cbState.update({
        where: { id: "singleton" },
        data: { keyRate: calculatedKeyRate }
      });

      // Логування в газети або новини
      await db.newspaper.updateMany({
        where: { isOfficial: true },
        data: {
          articles: {
            create: {
              title: `🏛️ ЦБ оновив Облікову Ставку до ${calculatedKeyRate}%`,
              content: `Центральний Банк застосував монетарне правило Тейлора: у зв'язку з інфляцією ${inflation.toFixed(1)}%, облікову ставку встановлено на рівні ${calculatedKeyRate}%.`,
              fakeRatio: 0.0
            }
          }
        }
      }).catch(() => {});
    }

    // 2. 📊 ОБЛІК ГРОШОВИХ АГРЕГАТІВ M0, M1, M2
    const totalPlayerBalances = await db.user.aggregate({ _sum: { balance: true } });
    const totalStateTreasury = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    const totalBankReserves = await db.bank.aggregate({ _sum: { reserve: true } });
    const totalBondsAmount = await db.bond.aggregate({ _sum: { amount: true } });

    const m0 = Math.round((totalPlayerBalances._sum.balance || 0) + (totalStateTreasury?.treasury || 0));
    const m1 = Math.round(m0 + (totalBankReserves._sum.reserve || 0));
    const m2 = Math.round(m1 + (totalBondsAmount._sum.amount || 0));

    await db.moneySupplyStats.create({
      data: { m0, m1, m2, inflation }
    });

    // 3. 💱 ВАЛЮТНІ ІНТЕРВЕНЦІЇ ЦБ НА FOREX
    const currentUsd = system.usdRate;
    const TARGET_USD = 40.0;

    if (currentUsd > 42.0 && cb.usdReserves >= 10000) {
      // Девальвація Dirt -> ЦБ продає USD для збиття курсу
      const sellAmount = 10000;
      const newUsdRate = Math.max(38.0, currentUsd - 0.8);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            usdReserves: { decrement: sellAmount },
            totalInterventionsVolume: { increment: sellAmount * currentUsd }
          }
        }),
        db.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: newUsdRate }
        }),
        db.cbInterventionLog.create({
          data: {
            type: "SELL_USD",
            currency: "USD",
            amount: sellAmount,
            rateAtIntervention: currentUsd,
            reason: `Курс USD досяг ${currentUsd} Dirt/$. ЦБ провів валютну інтервенцію для стабілізації національної валюти.`
          }
        })
      ]);
    } else if (currentUsd < 38.0) {
      // Стрімке зміцнення Dirt -> ЦБ скуповує USD в ЗВР
      const buyAmount = 10000;
      const newUsdRate = Math.min(42.0, currentUsd + 0.8);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            usdReserves: { increment: buyAmount },
            totalInterventionsVolume: { increment: buyAmount * currentUsd }
          }
        }),
        db.systemState.update({
          where: { id: "singleton" },
          data: { usdRate: newUsdRate }
        }),
        db.cbInterventionLog.create({
          data: {
            type: "BUY_USD",
            currency: "USD",
            amount: buyAmount,
            rateAtIntervention: currentUsd,
            reason: `Стрімке зміцнення Dirt до ${currentUsd} Dirt/$. ЦБ здійснив викуп валюти для поповнення ЗВР.`
          }
        })
      ]);
    }

    // 4. 🏦 БАНКІВСЬКИЙ НАГЛЯД ТА НОРМАТИВ RRR%
    const activeBanks = await db.bank.findMany({
      where: { isClosedByCB: false, isBankrupt: false },
      include: { loans: true }
    });

    for (const b of activeBanks) {
      const totalLoansAmount = b.loans.reduce((s: number, l: any) => s + l.amount, 0);
      const rrrRequired = totalLoansAmount * (cb.rrrPercentage / 100);

      if (b.reserve < rrrRequired && totalLoansAmount > 5000) {
        // Порушення нормативу резервування
        await db.cbSanctionLog.create({
          data: {
            bankId: b.id,
            bankName: b.name,
            sanctionType: "WARNING",
            fineAmount: 0,
            reason: `Порушення нормативу обов'язкових резервів (RRR 10%). Резерв ${Math.round(b.reserve)} Dirt < Потрібно ${Math.round(rrrRequired)} Dirt.`
          }
        });
      }
    }
  } catch (e) {
    console.error("[CBEngine Error]", e);
  }
}
