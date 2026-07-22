import { prisma } from "@/lib/prisma";

const db = prisma as any;

export async function ensureCbState() {
  await db.cbState.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      usdReserves: 0,
      eurReserves: 0,
      goldReserves: 0,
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
    const baseRate = 5.0;
    const inflationGap = inflation - targetInflation;
    const calculatedKeyRate = Math.min(25.0, Math.max(1.0, Math.round((baseRate + 1.5 * inflationGap) * 10) / 10));

    if (cb.keyRate !== calculatedKeyRate) {
      await db.cbState.update({
        where: { id: "singleton" },
        data: { keyRate: calculatedKeyRate }
      });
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

    // 3. 💱 ДВОФАКТОРНІ ВАЛЮТНІ ІНТЕРВЕНЦІЇ ЦБ (USD & EUR)
    const currentUsd = system.usdRate;
    const currentEur = system.eurRate || 42.0;

    // 💵 USD Інтервенції & Купівля в ЗВР
    if (currentUsd > 42.0 && cb.usdReserves >= 500) {
      // Продаж USD -> спалення надлишку долара, поповнення Dirt балансу ЦБ
      const sellAmount = Math.min(5000, cb.usdReserves);
      const getDirt = sellAmount * currentUsd;
      const newUsdRate = Math.max(38.0, currentUsd - 0.5);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            usdReserves: { decrement: sellAmount },
            dirtReserves: { increment: getDirt },
            totalInterventionsVolume: { increment: getDirt }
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
            reason: `Курс USD досяг ${currentUsd} Dirt/$. ЦБ провів продажу $${sellAmount.toLocaleString()} зі ЗВР.`
          }
        })
      ]);
    } else if (currentUsd <= 39.5 && cb.dirtReserves >= 20000) {
      // ЦБ сам купує USD за власні кошти Dirt для поповнення ЗВР!
      const buyDirt = 20000;
      const boughtUsd = Math.round((buyDirt / currentUsd) * 100) / 100;
      const newUsdRate = Math.min(42.0, currentUsd + 0.3);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            dirtReserves: { decrement: buyDirt },
            usdReserves: { increment: boughtUsd },
            totalInterventionsVolume: { increment: buyDirt }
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
            amount: boughtUsd,
            rateAtIntervention: currentUsd,
            reason: `ЦБ автономно здійснив викуп $${boughtUsd.toLocaleString()} USD за власні кошти Dirt (${buyDirt} Dirt) для поповнення ЗВР.`
          }
        })
      ]);
    }

    // 💶 EUR Інтервенції & Купівля в ЗВР
    if (currentEur > 44.0 && cb.eurReserves >= 500) {
      const sellAmount = Math.min(5000, cb.eurReserves);
      const getDirt = sellAmount * currentEur;
      const newEurRate = Math.max(40.0, currentEur - 0.5);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            eurReserves: { decrement: sellAmount },
            dirtReserves: { increment: getDirt },
            totalInterventionsVolume: { increment: getDirt }
          }
        }),
        db.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: newEurRate }
        }),
        db.cbInterventionLog.create({
          data: {
            type: "SELL_EUR",
            currency: "EUR",
            amount: sellAmount,
            rateAtIntervention: currentEur,
            reason: `Курс EUR досяг ${currentEur} Dirt/€. ЦБ провів продажу €${sellAmount.toLocaleString()} зі ЗВР.`
          }
        })
      ]);
    } else if (currentEur <= 41.5 && cb.dirtReserves >= 20000) {
      // ЦБ сам купує EUR за власні кошти Dirt для поповнення ЗВР!
      const buyDirt = 20000;
      const boughtEur = Math.round((buyDirt / currentEur) * 100) / 100;
      const newEurRate = Math.min(44.0, currentEur + 0.3);

      await db.$transaction([
        db.cbState.update({
          where: { id: "singleton" },
          data: {
            dirtReserves: { decrement: buyDirt },
            eurReserves: { increment: boughtEur },
            totalInterventionsVolume: { increment: buyDirt }
          }
        }),
        db.systemState.update({
          where: { id: "singleton" },
          data: { eurRate: newEurRate }
        }),
        db.cbInterventionLog.create({
          data: {
            type: "BUY_EUR",
            currency: "EUR",
            amount: boughtEur,
            rateAtIntervention: currentEur,
            reason: `ЦБ автономно здійснив викуп €${boughtEur.toLocaleString()} EUR за власні кошти Dirt (${buyDirt} Dirt) для поповнення ЗВР.`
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
