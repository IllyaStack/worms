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

      // 1. Динамічне коригування Ключової Ставки Центрабанку
      const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
      if (cb) {
        const rateDelta = (Math.random() * 0.8 - 0.35); // від -0.35% до +0.45%
        let newKeyRate = Math.min(30.0, Math.max(2.0, cb.keyRate + rateDelta));
        
        const users = await prisma.user.findMany({ select: { balance: true } });
        const banks = await prisma.bank.findMany({ select: { reserve: true } });
        const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });

        const totalUserMoney = users.reduce((acc, u) => acc + u.balance, 0);
        const totalBankReserves = banks.reduce((acc, b) => acc + b.reserve, 0);
        const totalCoalitionMoney = coalitions.reduce((acc, c) => acc + c.treasury, 0);
        const newGdp = Math.round(totalUserMoney + totalBankReserves + totalCoalitionMoney + cb.bailoutFund + (totalSupplyRate * 200));

        await prisma.centralBank.update({
          where: { id: "singleton" },
          data: { keyRate: newKeyRate, gdp: newGdp }
        });
      }

      // 2. ГАРАНТОВАНЕ масове поповнення (по 3 нові черв'яки та 3 нових екіпірування щохвилини)
      const prefixes = ["Швидкий", "Грунтовий", "Підземний", "Супер-Грунтовий", "Механізований", "Титановий", "Квантовий", "Атомний", "Гігантський"];
      const names = ["Черв'як", "Хробак", "Шахтар", "Рихлитель", "Землерий", "Бурильник"];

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
        } else if (rand > 0.85) {
          rarity = Rarity.LEGENDARY;
          hashRate = Math.round((45 + Math.random() * 45) * 10) / 10;
          price = Math.round(hashRate * 120);
        } else if (rand > 0.60) {
          rarity = Rarity.EPIC;
          hashRate = Math.round((12 + Math.random() * 13) * 10) / 10;
          price = Math.round(hashRate * 90);
        } else if (rand > 0.30) {
          rarity = Rarity.RARE;
          hashRate = Math.round((4 + Math.random() * 4) * 10) / 10;
          price = Math.round(hashRate * 70);
        } else {
          rarity = Rarity.COMMON;
          hashRate = Math.round((1 + Math.random() * 2) * 10) / 10;
          price = Math.round(hashRate * 50);
        }

        const namePrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const nameBase = names[Math.floor(Math.random() * names.length)];
        const name = rarity === Rarity.ANICHKIN ? `Особливий Анічкін #${Math.floor(Math.random() * 999)}` : `${namePrefix} ${nameBase} #${Math.floor(Math.random() * 999)}`;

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

      // Додаємо 3 нові одиниці екіпірування
      const equipTemplates = [
        { name: "Типова Лопата", bonusRate: 2, price: 150 },
        { name: "Посилена Шолом-Лопата", bonusRate: 5, price: 400 },
        { name: "Електричний Бур", bonusRate: 12, price: 1000 },
        { name: "Нітро-Гумусний Покращувач", bonusRate: 25, price: 2500 },
        { name: "Лазерний Рихлитель 3000", bonusRate: 55, price: 6000 }
      ];
      const newEquips = [];
      for (let i = 0; i < 3; i++) {
        const item = equipTemplates[Math.floor(Math.random() * equipTemplates.length)];
        newEquips.push({
          name: `${item.name} #${Math.floor(Math.random() * 999)}`,
          bonusRate: item.bonusRate,
          price: item.price,
          isForSale: true,
          ownerId: null
        });
      }
      await prisma.equipment.createMany({ data: newEquips });

      // 3. Прострочені кредити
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

      // 4. Нарахування прибутку та XP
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
