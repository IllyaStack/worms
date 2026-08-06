import { prisma } from "@/lib/prisma";

const db = prisma as any;

export async function ensureCbState() {
  await db.cbState.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      dirtReserves: 100000,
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

    const currentUsd = system.usdRate;
    const currentEur = system.eurRate || 42.5;

    // ⛏️ 0. ВИДОБУТОК СТРАТЕГІЧНОГО РЕЗЕРВУ ЧЕРВ'ЯКІВ ЦБ ПРЯМО У ВЛАСНИЙ КАПІТАЛ DIRT
    const cbReserveWorms = await db.worm.findMany({
      where: { ownerId: null, isForSale: false }
    });
    const totalCbWormsHashRate = cbReserveWorms.reduce((sum: number, w: any) => sum + (w.hashRate || 0), 0);
    const cbMinedDirt = Math.round((totalCbWormsHashRate / 4) * 100) / 100;

    if (cbMinedDirt > 0) {
      await db.cbState.update({
        where: { id: "singleton" },
        data: { dirtReserves: { increment: cbMinedDirt } }
      });
    }

    // 1. 📈 РОЗРАХУНОК ОБЛІКОВОЇ СТАВКИ ЗА ПРАВИЛОМ ТЕЙЛОРА (з врахуванням девальвації USD)
    // KeyRate = Base (5.0%) + 1.5 * (Inflation - Target) + 0.2 * Math.max(0, usdRate - 40.0)
    const baseRate = 5.0;
    const inflationGap = inflation - targetInflation;
    const devaluationGap = Math.max(0, currentUsd - 40.0);
    const calculatedKeyRate = Math.min(25.0, Math.max(1.0, Math.round((baseRate + 1.5 * inflationGap + 0.2 * devaluationGap) * 10) / 10));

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

    // 3. 💱 ЕКСТРЕНІ ВАЛЮТНІ ІНТЕРВЕНЦІЇ ТА СКУПКА ЦБ (USD & EUR)

    // 💵 USD АНТИДЕВАЛЬВАЦІЙНИЙ МЕХАНІЗМ (Якщо USD > 42.0)
    if (currentUsd > 42.0) {
      if (cb.usdReserves >= 500) {
        // Продаж накопичених USD зі ЗВР
        const sellAmount = Math.min(5000, cb.usdReserves);
        const getDirt = sellAmount * currentUsd;
        const newUsdRate = Math.max(40.0, currentUsd - 1.2);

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
              reason: `Курс USD підскочив до ${currentUsd} Dirt/$. ЦБ здійснив продаж $${sellAmount.toLocaleString()} зі ЗВР для гасіння девальвації.`
            }
          })
        ]);
      } else {
        // Екстрена відкрита інтервенція ЦБ (корекція курсу долара відкритими операціями)
        const dropAmount = Math.min(2.5, currentUsd - 40.0);
        const newUsdRate = Math.max(40.0, Math.round((currentUsd - dropAmount) * 100) / 100);
        const acquiredUsd = Math.round((25000 / currentUsd) * 100) / 100;

        await db.$transaction([
          db.systemState.update({
            where: { id: "singleton" },
            data: { usdRate: newUsdRate }
          }),
          db.cbState.update({
            where: { id: "singleton" },
            data: {
              usdReserves: { increment: acquiredUsd },
              totalInterventionsVolume: { increment: 25000 }
            }
          }),
          db.cbInterventionLog.create({
            data: {
              type: "STABILIZE_USD",
              currency: "USD",
              amount: acquiredUsd,
              rateAtIntervention: currentUsd,
              reason: `Екстрена монетарна інтервенція ЦБ: курс USD збито з ${currentUsd} до ${newUsdRate} Dirt/$, викуплено $${acquiredUsd} у ЗВР.`
            }
          })
        ]);
      }
    } else if (currentUsd <= 39.5 && cb.dirtReserves >= 10000) {
      // Автономна скупка USD ЦБ у ЗВР
      const buyDirt = 10000;
      const boughtUsd = Math.round((buyDirt / currentUsd) * 100) / 100;
      const newUsdRate = Math.min(42.0, currentUsd + 0.4);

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

    // 💶 EUR АНТИДЕВАЛЬВАЦІЙНИЙ МЕХАНІЗМ (Якщо EUR > 44.0)
    if (currentEur > 44.0) {
      if (cb.eurReserves >= 500) {
        const sellAmount = Math.min(5000, cb.eurReserves);
        const getDirt = sellAmount * currentEur;
        const newEurRate = Math.max(42.5, currentEur - 1.2);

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
              reason: `Курс EUR підскочив до ${currentEur} Dirt/€. ЦБ здійснив продаж €${sellAmount.toLocaleString()} зі ЗВР.`
            }
          })
        ]);
      } else {
        const dropAmount = Math.min(2.5, currentEur - 42.5);
        const newEurRate = Math.max(42.5, Math.round((currentEur - dropAmount) * 100) / 100);
        const acquiredEur = Math.round((25000 / currentEur) * 100) / 100;

        await db.$transaction([
          db.systemState.update({
            where: { id: "singleton" },
            data: { eurRate: newEurRate }
          }),
          db.cbState.update({
            where: { id: "singleton" },
            data: {
              eurReserves: { increment: acquiredEur },
              totalInterventionsVolume: { increment: 25000 }
            }
          }),
          db.cbInterventionLog.create({
            data: {
              type: "STABILIZE_EUR",
              currency: "EUR",
              amount: acquiredEur,
              rateAtIntervention: currentEur,
              reason: `Екстрена монетарна інтервенція ЦБ: курс EUR збито з ${currentEur} до ${newEurRate} Dirt/€, викуплено €${acquiredEur} у ЗВР.`
            }
          })
        ]);
      }
    } else if (currentEur <= 41.5 && cb.dirtReserves >= 10000) {
      const buyDirt = 10000;
      const boughtEur = Math.round((buyDirt / currentEur) * 100) / 100;
      const newEurRate = Math.min(44.0, currentEur + 0.4);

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

      // 4.1 ШІ БАНКИ - Адаптація ставки
      if (!b.ownerId) {
        let newRate = b.interestRate;
        if (b.reserve < rrrRequired * 1.5) {
          newRate = Math.min(25.0, b.interestRate + (Math.random() * 2));
        } else if (b.reserve > rrrRequired * 5) {
          newRate = Math.max(2.0, b.interestRate - (Math.random() * 1.5));
        }
        if (Math.abs(newRate - b.interestRate) >= 0.1) {
          await db.bank.update({ where: { id: b.id }, data: { interestRate: Math.round(newRate * 10) / 10 } });
        }
      }

      // 4.2 САНКЦІЇ
      if (b.reserve < rrrRequired && totalLoansAmount > 5000) {
        const warnings = await db.cbSanctionLog.count({ where: { bankId: b.id, sanctionType: "WARNING" } });

        if (warnings >= 3) {
          // Закриття банку за систематичні порушення
          await db.bank.update({ where: { id: b.id }, data: { isClosedByCB: true } });
          await db.cbSanctionLog.create({
            data: {
              bankId: b.id,
              bankName: b.name,
              sanctionType: "CLOSURE",
              fineAmount: 0,
              reason: `Банк ліквідовано ЦБ за систематичне порушення нормативу RRR. Резерв ${Math.round(b.reserve)} < Потрібно ${Math.round(rrrRequired)} Dirt.`
            }
          });
        } else {
          // Попередження
          await db.cbSanctionLog.create({
            data: {
              bankId: b.id,
              bankName: b.name,
              sanctionType: "WARNING",
              fineAmount: 0,
              reason: `Порушення нормативу обов'язкових резервів (RRR ${cb.rrrPercentage}%). Резерв ${Math.round(b.reserve)} Dirt < Потрібно ${Math.round(rrrRequired)} Dirt.`
            }
          });
        }
      }
    }
  } catch (e) {
    console.error("[CBEngine Error]", e);
  }
}
