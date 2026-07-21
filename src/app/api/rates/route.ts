import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Rarity } from "@/generated/prisma/client";

export const dynamic = 'force-dynamic';

async function autoTickIfStale(updatedAt: Date | undefined) {
  // Оновлювати якщо минуло > 15 секунд
  if (!updatedAt || (new Date().getTime() - new Date(updatedAt).getTime()) > 15000) {
    try {
      const allWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
      const totalSupplyRate = allWorms.reduce((acc, w) => acc + w.hashRate, 0);

      const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
      let currentUsd = state ? state.usdRate : 40.0;
      let currentEur = state ? state.eurRate : 42.5;
      let currencyName = state ? state.currencyName : "Dirt";
      let currencyVersion = state ? state.currencyVersion : 1;

      const supplyImpact = (totalSupplyRate / 100) * 0.4;
      const usdShift = (Math.random() * 2.5) - 1.2;
      const eurShift = (Math.random() * 2.5) - 1.1;

      currentUsd = Math.max(15.0, currentUsd + usdShift + supplyImpact);
      currentEur = Math.max(16.0, currentEur + eurShift + supplyImpact * 1.05);

      if (currentUsd > 150.0 || currentEur > 160.0) {
        currencyVersion += 1;
        currencyName = `Dirt v${currencyVersion}.0`;
        currentUsd = 40.0;
        currentEur = 42.5;

        const users = await prisma.user.findMany();
        for (const u of users) {
          await prisma.user.update({
            where: { id: u.id },
            data: { balance: Math.max(10, Math.floor(u.balance / 10)) }
          });
        }
      }

      await prisma.systemState.upsert({
        where: { id: "singleton" },
        update: { usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion },
        create: { id: "singleton", usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion }
      });

      // 1. Податок на розкіш та багатство (> 50,000 Dirt)
      const wealthyUsers = await prisma.user.findMany({ where: { balance: { gt: 50000 } } });
      let totalTaxCollected = 0;
      for (const u of wealthyUsers) {
        const excess = u.balance - 50000;
        const tax = Math.round(excess * 0.015);
        if (tax > 0) {
          totalTaxCollected += tax;
          await prisma.user.update({
            where: { id: u.id },
            data: { balance: { decrement: tax } }
          });
        }
      }

      // 2. Виплата Облігацій ЦБ при настанні терміну
      const maturedBonds = await prisma.bond.findMany({ where: { dueDate: { lt: new Date() } } });
      for (const bond of maturedBonds) {
        const payout = Math.round(bond.amount * (1 + bond.interestRate / 100));
        await prisma.user.update({
          where: { id: bond.userId },
          data: { balance: { increment: payout } }
        });
        await prisma.bond.delete({ where: { id: bond.id } });
      }

      // 3. Очищення застарілих лотів системних черв'яків (> 30 хвилин, окрім БОСА)
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
      await prisma.worm.deleteMany({
        where: {
          ownerId: null,
          isForSale: true,
          rarity: { not: Rarity.BOSS },
          createdAt: { lt: thirtyMinsAgo }
        }
      });

      // 4. Ключова ставка, ВВП та Кількісне Посилення (Quantitative Tightening)
      const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
      if (cb) {
        const rateDelta = (Math.random() * 0.8 - 0.35);
        let newKeyRate = Math.min(30.0, Math.max(2.0, cb.keyRate + rateDelta));
        
        const users = await prisma.user.findMany({ select: { balance: true } });
        const banks = await prisma.bank.findMany({ select: { reserve: true } });
        const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });

        const totalUserMoney = users.reduce((acc, u) => acc + u.balance, 0);
        const totalBankReserves = banks.reduce((acc, b) => acc + b.reserve, 0);
        const totalCoalitionMoney = coalitions.reduce((acc, c) => acc + c.treasury, 0);
        
        const cbReserveWorms = await prisma.worm.findMany({ where: { ownerId: null, isForSale: false } });
        const cbWormValue = cbReserveWorms.reduce((acc, w) => acc + (w.hashRate * 150), 0);

        const newGdp = Math.round(totalUserMoney + totalBankReserves + totalCoalitionMoney + cb.bailoutFund + cbWormValue + (totalSupplyRate * 200));

        await prisma.centralBank.update({
          where: { id: "singleton" },
          data: {
            keyRate: newKeyRate,
            gdp: newGdp,
            bailoutFund: { increment: totalTaxCollected }
          }
        });

        // Інтервенція ЦБ у разі високої інфляції
        if (currentUsd > 75.0 && cb.bailoutFund > 50000) {
          const p2pWorm = await prisma.worm.findFirst({
            where: { isForSale: true, ownerId: { not: null } }
          });
          if (p2pWorm && p2pWorm.price) {
            await prisma.worm.update({
              where: { id: p2pWorm.id },
              data: { ownerId: null, isForSale: false, price: null }
            });
            await prisma.user.update({
              where: { id: p2pWorm.ownerId! },
              data: { balance: { increment: p2pWorm.price } }
            });
          }
        }
      }

      // 5. Конфіскація черв'яків за неплатежами
      const overdueLoans = await prisma.loan.findMany({
        where: { dueDate: { lt: new Date() } },
        include: { user: { include: { worms: true } } }
      });

      for (const loan of overdueLoans) {
        if (loan.user.worms.length > 0) {
          const confiscatedWorm = loan.user.worms[0];
          await prisma.worm.update({
            where: { id: confiscatedWorm.id },
            data: { ownerId: null, isForSale: false, price: null }
          });
        } else {
          await prisma.user.update({
            where: { id: loan.userId },
            data: { bannedUntil: new Date(Date.now() + 5 * 60 * 1000) }
          });
        }
        await prisma.loan.delete({ where: { id: loan.id } });
      }

      // 6. Поповнення асортименту новими лотами
      const prefixes = [
        "Кібер", "Кристалічний", "Атомний", "Магматичний", "Квантовий",
        "Титановий", "Золотий Імператорський", "Нано", "Алхімічний", "Неоновий", "Тіньовий"
      ];
      const bases = [
        "Алмазогриз", "Вектор", "Глибиноз", "Рихлитель", "Шахтар 3000",
        "Дриль", "Грунтообробник", "Молот", "Спектр"
      ];

      const newWorms = [];
      for (let i = 0; i < 3; i++) {
        const rand = Math.random();
        let rarity: Rarity = Rarity.COMMON;
        let hashRate = 1;
        let price = 150;

        if (rand > 0.96) {
          rarity = Rarity.ANICHKIN;
          hashRate = 0.1;
          price = 50000;
        } else if (rand > 0.91) {
          rarity = Rarity.CHARLIE_KIRKA;
          hashRate = 0;
          price = 12000;
        } else if (rand > 0.78) {
          rarity = Rarity.LEGENDARY;
          hashRate = Math.round((45 + Math.random() * 45) * 10) / 10;
          price = Math.round(hashRate * 120);
        } else if (rand > 0.52) {
          rarity = Rarity.EPIC;
          hashRate = Math.round((12 + Math.random() * 13) * 10) / 10;
          price = Math.round(hashRate * 90);
        } else if (rand > 0.25) {
          rarity = Rarity.RARE;
          hashRate = Math.round((4 + Math.random() * 4) * 10) / 10;
          price = Math.round(hashRate * 70);
        } else {
          rarity = Rarity.COMMON;
          hashRate = Math.round((1 + Math.random() * 2) * 10) / 10;
          price = Math.round(hashRate * 50);
        }

        const namePrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const nameBase = bases[Math.floor(Math.random() * bases.length)];
        const name = rarity === Rarity.CHARLIE_KIRKA ? `Чарлі Кирка #${Math.floor(Math.random() * 999)}` : rarity === Rarity.ANICHKIN ? `Особливий Анічкін #${Math.floor(Math.random() * 999)}` : `${namePrefix} ${nameBase} #${Math.floor(Math.random() * 999)}`;

        newWorms.push({
          name,
          rarity,
          hashRate,
          price,
          isForSale: true,
          ownerId: null
        });
      }

      await prisma.worm.createMany({ data: newWorms });

      // 7. Нарахування прибутку та XP
      const avgRate = (currentUsd + currentEur) / 2;
      const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;
      const activeUsers = await prisma.user.findMany({
        include: { worms: { include: { equipment: true } }, coalition: true }
      });

      for (const u of activeUsers) {
        if (u.bannedUntil && new Date(u.bannedUntil) > new Date()) continue;
        let profit = 0;
        for (const worm of u.worms) {
          const equipBonus = worm.equipment ? worm.equipment.bonusRate : 0;
          profit += worm.hashRate + equipBonus;
          const newXp = worm.xp + 5;
          let newLevel = worm.level;
          let newHashRate = worm.hashRate;
          if (newXp >= newLevel * 100) {
            newLevel += 1;
            newHashRate = Math.round((worm.hashRate * 1.1) * 10) / 10;
          }
          await prisma.worm.update({ where: { id: worm.id }, data: { xp: newXp, level: newLevel, hashRate: newHashRate } });
        }
        const coalitionBonus = u.coalition ? 1.05 : 1.0;
        const finalProfit = Math.round(profit * amortizationFactor * coalitionBonus * 10) / 10;
        if (finalProfit > 0) {
          await prisma.user.update({ where: { id: u.id }, data: { balance: { increment: finalProfit } } });
        }
      }
    } catch (e) {}
  }
}

export async function GET() {
  try {
    let state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    await autoTickIfStale(state?.updatedAt);
    state = await prisma.systemState.findUnique({ where: { id: "singleton" } });

    const usdRate = state ? state.usdRate : 40.0;
    const eurRate = state ? state.eurRate : 42.5;
    const currencyName = state ? state.currencyName : "Dirt";
    const currencyVersion = state ? state.currencyVersion : 1;

    const dirtInUsd = 1 / usdRate;
    const dirtInEur = 1 / eurRate;

    return NextResponse.json({
      usdRate,
      eurRate,
      currencyName,
      currencyVersion,
      dirtInUsd,
      dirtInEur,
      updatedAt: state?.updatedAt || new Date()
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
