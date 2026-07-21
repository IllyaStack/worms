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

  await prisma.systemState.upsert({
    where: { id: "singleton" },
    update: { usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion },
    create: { id: "singleton", usdRate: currentUsd, eurRate: currentEur, currencyName, currencyVersion }
  });

  return { currentUsd, currentEur, totalSupplyRate };
}

async function runCentralBankAuditCycle(usdRate: number, eurRate: number, totalSupplyRate: number) {
  // Очищення застарілих лотів системних черв'яків (> 30 хвилин, окрім БОСА)
  const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
  await prisma.worm.deleteMany({
    where: {
      ownerId: null,
      isForSale: true,
      rarity: { not: Rarity.BOSS },
      createdAt: { lt: thirtyMinsAgo }
    }
  });

  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  if (!cb) return;

  const users = await prisma.user.findMany({ select: { balance: true } });
  const banks = await prisma.bank.findMany({ select: { reserve: true } });
  const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });

  const totalUserMoney = users.reduce((acc, u) => acc + u.balance, 0);
  const totalBankReserves = banks.reduce((acc, b) => acc + b.reserve, 0);
  const totalCoalitionMoney = coalitions.reduce((acc, c) => acc + c.treasury, 0);
  
  const cbReserveWorms = await prisma.worm.findMany({ where: { ownerId: null, isForSale: false } });
  const cbWormValue = cbReserveWorms.reduce((acc, w) => acc + (w.hashRate * 150), 0);

  const newGdp = Math.round(totalUserMoney + totalBankReserves + totalCoalitionMoney + cb.bailoutFund + cbWormValue + (totalSupplyRate * 200));

  const rateDelta = (Math.random() * 0.8 - 0.35);
  let newKeyRate = Math.min(30.0, Math.max(2.0, cb.keyRate + rateDelta));

  await prisma.centralBank.update({
    where: { id: "singleton" },
    data: { keyRate: newKeyRate, gdp: newGdp }
  });

  // Спавн лотів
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
}

console.log("Воркер запущено. Очищення застарілих лотів та ротація...");
ensureEconomyInitialized();

cron.schedule('* * * * *', async () => {
  const { currentUsd, currentEur, totalSupplyRate } = await updateRatesAndSupply();
  await runCentralBankAuditCycle(currentUsd, currentEur, totalSupplyRate);
});
