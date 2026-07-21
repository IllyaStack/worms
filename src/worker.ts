import 'dotenv/config';
import { PrismaClient, Rarity } from './generated/prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import cron from 'node-cron';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function ensureEconomyInitialized() {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  if (!cb) {
    await prisma.centralBank.create({
      data: { id: "singleton", keyRate: 5.0, bailoutFund: 100000, gdp: 500000, totalLoans: 0 }
    });
  }

  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  if (!state) {
    await prisma.systemState.create({
      data: { id: "singleton", usdRate: 40.0, eurRate: 42.5, currencyName: "Dirt", currencyVersion: 1 }
    });
  }

  const officialPaper = await prisma.newspaper.findUnique({ where: { name: "Урядовий Фінансовий Вісник" } });
  if (!officialPaper) {
    await prisma.newspaper.create({
      data: { name: "Урядовий Фінансовий Вісник", isOfficial: true }
    });
  }

  const yellowPaper = await prisma.newspaper.findUnique({ where: { name: "Черв'ячна Жовта Преса" } });
  if (!yellowPaper) {
    await prisma.newspaper.create({
      data: { name: "Черв'ячна Жовта Преса", isOfficial: false }
    });
  }

  const generalPaper = await prisma.newspaper.findUnique({ where: { name: "Загальний Вісник Черв'яків" } });
  if (!generalPaper) {
    await prisma.newspaper.create({
      data: { name: "Загальний Вісник Черв'яків", isOfficial: true }
    });
  }

  const bankCount = await prisma.bank.count();
  if (bankCount === 0) {
    await prisma.bank.createMany({
      data: [
        { name: "Черв'якПриват", reserve: 25000, interestRate: 7.5 },
        { name: "КротоБанк", reserve: 15000, interestRate: 9.0 },
        { name: "МоноЧерв'як", reserve: 12000, interestRate: 6.8 }
      ]
    });
  }
}

async function updateRatesAndSupply() {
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

    console.log(`[HYPERINFLATION] Гіперінфляція! Нова валюта: ${currencyName}`);

    const users = await prisma.user.findMany();
    for (const u of users) {
      await prisma.user.update({
        where: { id: u.id },
        data: { balance: Math.max(10, Math.floor(u.balance / 10)) }
      });
    }

    const officialPaper = await prisma.newspaper.findUnique({ where: { name: "Урядовий Фінансовий Вісник" } });
    if (officialPaper) {
      await prisma.article.create({
        data: {
          newspaperId: officialPaper.id,
          title: `🚨 ДЕНОМІНАЦІЯ ВАЛЮТИ: Запущено ${currencyName}!`,
          content: `Через гіперінфляційні ризики Центральний Банк деномінував баланси та випустив нову грошову одиницю ${currencyName}.`,
          category: "CB",
          isFake: false
        }
      });
    }
  }

  await prisma.systemState.upsert({
    where: { id: "singleton" },
    update: { usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion },
    create: { id: "singleton", usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion }
  });

  return { currentUsd, currentEur, totalSupplyRate };
}

async function runCentralBankAuditCycle(usdRate: number, eurRate: number, totalSupplyRate: number) {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  if (!cb) return;

  const users = await prisma.user.findMany({ select: { balance: true } });
  const banks = await prisma.bank.findMany({ select: { reserve: true } });
  const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });

  const totalUserMoney = users.reduce((acc, u) => acc + u.balance, 0);
  const totalBankReserves = banks.reduce((acc, b) => acc + b.reserve, 0);
  const totalCoalitionMoney = coalitions.reduce((acc, c) => acc + c.treasury, 0);
  const bailout = cb.bailoutFund;

  const newGdp = Math.round(totalUserMoney + totalBankReserves + totalCoalitionMoney + bailout + (totalSupplyRate * 200));

  // Динамічна щохвилинна зміна ключової ставки ЦБ
  const rateDelta = (Math.random() * 0.8 - 0.35); // від -0.35% до +0.45%
  let newKeyRate = Math.min(30.0, Math.max(2.0, cb.keyRate + rateDelta));

  await prisma.centralBank.update({
    where: { id: "singleton" },
    data: { keyRate: newKeyRate, gdp: newGdp }
  });

  // Завжди ротувати маркетплейс (Черв'яки & Екіпірування)
  const systemWormsCount = await prisma.worm.count({ where: { ownerId: null, isForSale: true } });
  if (systemWormsCount < 10) {
    const prefixes = ["Швидкий", "Грунтовий", "Підземний", "Супер-Грунтовий", "Механізований", "Титановий", "Квантовий"];
    const names = ["Черв'як", "Хробак", "Шахтар", "Рихлитель", "Землерий"];

    const rand = Math.random();
    let rarity: Rarity = Rarity.COMMON;
    let hashRate = 1;
    let price = 150;

    if (rand > 0.97) {
      rarity = Rarity.ANICHKIN;
      hashRate = 0.1;
      price = 50000;
    } else if (rand > 0.88) {
      rarity = Rarity.LEGENDARY;
      hashRate = Math.round((45 + Math.random() * 45) * 10) / 10;
      price = Math.round(hashRate * 120);
    } else if (rand > 0.65) {
      rarity = Rarity.EPIC;
      hashRate = Math.round((12 + Math.random() * 13) * 10) / 10;
      price = Math.round(hashRate * 90);
    } else if (rand > 0.35) {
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

    await prisma.worm.create({
      data: { name, rarity, hashRate, price, isForSale: true, ownerId: null }
    });
  }

  const equipCount = await prisma.equipment.count({ where: { isForSale: true, ownerId: null } });
  if (equipCount < 6) {
    const templates = [
      { name: "Типова Лопата", bonusRate: 2, price: 150 },
      { name: "Посилена Шолом-Лопата", bonusRate: 5, price: 400 },
      { name: "Електричний Бур", bonusRate: 12, price: 1000 },
      { name: "Нітро-Гумусний Покращувач", bonusRate: 25, price: 2500 },
      { name: "Лазерний Рихлитель 3000", bonusRate: 55, price: 6000 }
    ];
    const item = templates[Math.floor(Math.random() * templates.length)];
    await prisma.equipment.create({
      data: {
        name: `${item.name} #${Math.floor(Math.random() * 999)}`,
        bonusRate: item.bonusRate,
        price: item.price,
        isForSale: true,
        ownerId: null
      }
    });
  }

  // Перевірка прострочених кредитів
  const overdueLoans = await prisma.loan.findMany({
    where: { dueDate: { lt: new Date() } },
    include: { user: { include: { worms: true } } }
  });

  for (const loan of overdueLoans) {
    const totalDebt = Math.round(loan.amount * (1 + loan.interestRate / 100));

    if (loan.user.worms.length > 0) {
      const confiscated = loan.user.worms[0];
      await prisma.worm.delete({ where: { id: confiscated.id } });
    } else {
      const banUntil = new Date(Date.now() + 5 * 60 * 1000);
      await prisma.user.update({
        where: { id: loan.userId },
        data: { bannedUntil: banUntil }
      });
    }

    await prisma.loan.delete({ where: { id: loan.id } });
  }

  // --- Витрати на утримання організацій (Upkeep Costs) ---
  const allCoalitions = await prisma.coalition.findMany();
  for (const col of allCoalitions) {
    if (col.treasury >= 50) {
      await prisma.coalition.update({
        where: { id: col.id },
        data: { treasury: { decrement: 50 } }
      });
    }
  }

  const activeBanks = await prisma.bank.findMany({ where: { isBankrupt: false } });
  for (const b of activeBanks) {
    if (b.reserve > 100) {
      await prisma.bank.update({
        where: { id: b.id },
        data: { reserve: { decrement: 100 } }
      });
    }
  }

  const playerPapers = await prisma.newspaper.findMany({ where: { isOfficial: false, isClosed: false, ownerId: { not: null } } });
  for (const p of playerPapers) {
    if (!p.ownerId) continue;
    const owner = await prisma.user.findUnique({ where: { id: p.ownerId } });
    if (owner && owner.balance >= 25) {
      await prisma.user.update({
        where: { id: owner.id },
        data: { balance: { decrement: 25 } }
      });
    } else {
      await prisma.newspaper.update({
        where: { id: p.id },
        data: { isClosed: true }
      });
    }
  }
}

async function ensureBossExists() {
  const boss = await prisma.worm.findFirst({ where: { rarity: Rarity.BOSS } });
  if (!boss) {
    await prisma.worm.create({
      data: {
        name: "Володимир Попов",
        rarity: Rarity.BOSS,
        hashRate: 9999,
        price: 1000000,
        isForSale: true,
      }
    });
    console.log("Бос Володимир Попов з'явився на ринку!");
  }
}

console.log("Воркер запущено. Безперервна щохвилинна симуляція ставки ЦБ та оновлення лотів...");
ensureEconomyInitialized();
ensureBossExists();

cron.schedule('* * * * *', async () => {
  const { currentUsd, currentEur, totalSupplyRate } = await updateRatesAndSupply();
  await runCentralBankAuditCycle(currentUsd, currentEur, totalSupplyRate);

  const avgRate = (currentUsd + currentEur) / 2;
  const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;

  const users = await prisma.user.findMany({
    include: { worms: { include: { equipment: true } }, coalition: true }
  });

  for (const user of users) {
    if (user.bannedUntil && new Date(user.bannedUntil) > new Date()) {
      continue;
    }

    let profit = 0;

    for (const worm of user.worms) {
      if (!worm.ownerId) continue;
      const equipBonus = worm.equipment ? worm.equipment.bonusRate : 0;
      profit += worm.hashRate + equipBonus;

      const newXp = worm.xp + 5;
      let newLevel = worm.level;
      let newHashRate = worm.hashRate;

      if (newXp >= newLevel * 100) {
        newLevel += 1;
        newHashRate = Math.round((worm.hashRate * 1.1) * 10) / 10;
      }

      await prisma.worm.update({
        where: { id: worm.id },
        data: { xp: newXp, level: newLevel, hashRate: newHashRate }
      });
    }

    const coalitionBonus = user.coalition ? 1.05 : 1.0;
    const finalProfit = Math.round(profit * amortizationFactor * coalitionBonus * 10) / 10;

    if (finalProfit > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: { balance: { increment: finalProfit } }
      });
    }
  }
});
