import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

async function autoTickIfStale(updatedAt: Date | undefined) {
  if (!updatedAt || (new Date().getTime() - new Date(updatedAt).getTime()) > 60000) {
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

      // Прострочені кредити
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

      // Нарахування прибутку та XP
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
