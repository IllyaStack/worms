import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    // 1. Оновлення курсів USD / EUR
    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const allWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
    const totalSupplyRate = allWorms.reduce((acc, w) => acc + w.hashRate, 0);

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

    // 2. Аудит ЦБ та ВВП
    const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
    if (cb) {
      const users = await prisma.user.findMany({ select: { balance: true } });
      const banks = await prisma.bank.findMany({ select: { reserve: true } });
      const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });

      const totalUserMoney = users.reduce((acc, u) => acc + u.balance, 0);
      const totalBankReserves = banks.reduce((acc, b) => acc + b.reserve, 0);
      const totalCoalitionMoney = coalitions.reduce((acc, c) => acc + c.treasury, 0);
      const newGdp = Math.round(totalUserMoney + totalBankReserves + totalCoalitionMoney + cb.bailoutFund + (totalSupplyRate * 200));

      const moneySupplyM1 = totalUserMoney + totalBankReserves;
      let newKeyRate = cb.keyRate;
      if (currentUsd > 55 || currentEur > 58 || moneySupplyM1 > 500000) {
        newKeyRate = Math.min(30.0, cb.keyRate + 0.6);
      } else if (currentUsd < 32 && currentEur < 35) {
        newKeyRate = Math.max(2.0, cb.keyRate - 0.4);
      }

      await prisma.centralBank.update({
        where: { id: "singleton" },
        data: { keyRate: newKeyRate, gdp: newGdp }
      });
    }

    // 3. Прострочені кредити & Конфіскація
    const overdueLoans = await prisma.loan.findMany({
      where: { dueDate: { lt: new Date() } },
      include: { user: { include: { worms: true } } }
    });

    for (const loan of overdueLoans) {
      if (loan.user.worms.length > 0) {
        await prisma.worm.delete({ where: { id: loan.user.worms[0].id } });
      } else {
        await prisma.user.update({
          where: { id: loan.userId },
          data: { bannedUntil: new Date(Date.now() + 5 * 60 * 1000) }
        });
      }
      await prisma.loan.delete({ where: { id: loan.id } });
    }

    // 4. Витрати на утримання (Upkeep Costs)
    const allCoalitions = await prisma.coalition.findMany();
    for (const col of allCoalitions) {
      if (col.treasury >= 50) {
        await prisma.coalition.update({ where: { id: col.id }, data: { treasury: { decrement: 50 } } });
      }
    }

    const activeBanks = await prisma.bank.findMany({ where: { isBankrupt: false } });
    for (const b of activeBanks) {
      if (b.reserve > 100) {
        await prisma.bank.update({ where: { id: b.id }, data: { reserve: { decrement: 100 } } });
      }
    }

    // 5. Нарахування прибутку та XP черв'яків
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

    return NextResponse.json({ success: true, message: "Economy tick executed successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
