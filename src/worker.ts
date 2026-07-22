import 'dotenv/config';
import { PrismaClient, Rarity } from './generated/prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import cron from 'node-cron';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ---------------------------------------------------------------------------
// Newspaper definitions (з прихованими коефіцієнтами фейковості)
// ---------------------------------------------------------------------------
const SYSTEM_NEWSPAPERS = [
  { name: "🏛️ Урядовий Фінансовий Вісник", isOfficial: true,  fakeRatio: 0.00 }, // 0% фейків (100% Факти ЦБ)
  { name: "📰 Загальний Вісник Черв'яків", isOfficial: false, fakeRatio: 0.15 }, // 15% фейків (Основні атмосферні новини)
  { name: "🍺 Підземний Поголос",          isOfficial: false, fakeRatio: 0.45 }, // 45% фейків (Тавернові плітки та скандали)
  { name: "🕵️ Тіньовий Інсайдер",         isOfficial: false, fakeRatio: 0.65 }, // 65% фейків (Теорії змови про резерви)
  { name: "🌶️ Черв'ячна Жовта Преса",      isOfficial: false, fakeRatio: 0.85 }, // 85% фейків (Шокуючий клікбейт та фейки)
];

// ---------------------------------------------------------------------------
// Startup helpers
// ---------------------------------------------------------------------------
async function ensureEconomyInitialized() {
  await prisma.centralBank.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", keyRate: 5.0, bailoutFund: 100000, gdp: 500000, totalLoans: 0, totalPrinted: 0, reserveRatio: 25.0, qeActive: false }
  });
  await prisma.systemState.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", usdRate: 40.0, eurRate: 42.5, prevUsdRate: 40.0, inflationRate: 0.0, moneySupply: 0, currencyName: "Dirt", currencyVersion: 1 }
  });
}

async function ensureNewspapersExist() {
  // 1. Оновлюємо або створюємо 5 точних системних газет
  for (const np of SYSTEM_NEWSPAPERS) {
    await (prisma as any).newspaper.upsert({
      where: { name: np.name },
      update: { fakeRatio: np.fakeRatio },
      create: { name: np.name, isOfficial: np.isOfficial, fakeRatio: np.fakeRatio, isClosed: false },
    });
  }

  // 2. Очищаємо застарілі дублікати газет (якщо назва не входить до SYSTEM_NEWSPAPERS і вона без власника)
  const systemNames = SYSTEM_NEWSPAPERS.map(n => n.name);
  const oldDuplicates = await prisma.newspaper.findMany({
    where: {
      ownerId: null,
      name: { notIn: systemNames }
    }
  });

  for (const dup of oldDuplicates) {
    await prisma.article.deleteMany({ where: { newspaperId: dup.id } });
    await prisma.newspaper.deleteMany({ where: { id: dup.id } });
  }

  console.log("[Init] 5 Точних системних газет оновлено, дублікати вилучено.");
}

async function spawnCommercialBanks() {
  const bankCount = await prisma.bank.count({ where: { isClosedByCB: false } });
  if (bankCount >= 5) return; // Максимум 5 активних комерційних банків на ринку

  if (Math.random() > 0.3) return; // Рідкісний спавн (30% шанс раз на 10 хвилин)

  const bankNamesPool = [
    "Черв'ячний Ощадбанк", "Кристал-Інвест Банк", "Підземний Кредитний Союз",
    "Алмаз-Гарант Банк", "Магматичний Депозитний Центр", "Земляний Національний Банк"
  ];

  const existingBanks = await prisma.bank.findMany({ select: { name: true } });
  const existingNames = new Set(existingBanks.map(b => b.name));

  const availableNames = bankNamesPool.filter(n => !existingNames.has(n));
  if (availableNames.length === 0) return;

  const chosenName = availableNames[Math.floor(Math.random() * availableNames.length)];
  const initialReserve = Math.floor(Math.random() * 10000) + 15000; // 15,000 - 25,000 Dirt
  const interestRate = Math.round((Math.random() * 2 + 7.5) * 10) / 10; // 7.5% - 9.5%

  await prisma.bank.create({
    data: {
      name: chosenName,
      reserve: initialReserve,
      interestRate
    }
  });

  console.log(`[Bank Spawning] На ринку засновано новий комерційний банк: "${chosenName}" (Резерв: ${initialReserve} Dirt, Ставка: ${interestRate}%).`);
}

async function ensureCoalitionLeaders() {
  const coalitionsWithoutLeader = await prisma.coalition.findMany({
    where: { leaderId: null },
    include: { members: { take: 1 } }
  });
  for (const c of coalitionsWithoutLeader) {
    if (c.members.length > 0) {
      await prisma.coalition.update({
        where: { id: c.id },
        data: { leaderId: c.members[0].id }
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Core economic logic
// ---------------------------------------------------------------------------
async function runMonetaryPolicy() {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  if (!cb || !state) return null;

  const activeWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
  const totalHashRate = activeWorms.reduce((acc, w) => acc + w.hashRate, 0);

  const activeUsers = await prisma.user.findMany({ select: { balance: true } });
  const totalUserBalances = activeUsers.reduce((acc, u) => acc + u.balance, 0);
  const totalMoneySupply = totalUserBalances + cb.bailoutFund;

  await prisma.systemState.update({
    where: { id: "singleton" },
    data: { moneySupply: totalMoneySupply }
  });

  const prevUsd = state.usdRate;
  const rawInflation = prevUsd > 0 ? ((state.usdRate - state.prevUsdRate) / state.prevUsdRate) * 100 : 0;
  const smoothedInflation = state.inflationRate * 0.7 + rawInflation * 0.3;

  // ── 3. Automatic monetary policy reactions ───────────────────────────────
  let newKeyRate = cb.keyRate;
  let qeActive = cb.qeActive;
  let bailoutDelta = 0;
  let totalPrintedDelta = 0;
  let moneyPrintedThisTick = 0;

  const TARGET_KEY_RATE = 5.0; // Цільова нейтральна ставка ЦБ

  // --- RULE A: Anti-inflation tightening (Інфляція > 3%) ---
  if (smoothedInflation > 3.0) {
    const hike = Math.min(1.0, (smoothedInflation - 3.0) * 0.25);
    newKeyRate = Math.min(20.0, newKeyRate + hike);
    qeActive = false;
  }
  // --- RULE B: Anti-deflation easing / Low Inflation (< 1.5%) ---
  else if (smoothedInflation < 1.5) {
    const cut = Math.min(0.8, Math.max(0.2, (newKeyRate - TARGET_KEY_RATE) * 0.1));
    newKeyRate = Math.max(TARGET_KEY_RATE, newKeyRate - cut);
    qeActive = smoothedInflation < -0.5;
  }
  // --- RULE C: Normalisation ---
  else {
    if (newKeyRate > TARGET_KEY_RATE) newKeyRate = Math.max(TARGET_KEY_RATE, newKeyRate - 0.2);
    else if (newKeyRate < TARGET_KEY_RATE) newKeyRate = Math.min(TARGET_KEY_RATE, newKeyRate + 0.2);
    qeActive = false;
  }

  if (qeActive) {
    moneyPrintedThisTick = Math.min(5000, Math.max(300, totalMoneySupply * 0.008));
    totalPrintedDelta += moneyPrintedThisTick;

    const allUsers = await prisma.user.findMany({ select: { id: true, balance: true } });
    const totalBal = allUsers.reduce((s, u) => s + u.balance, 0) || 1;
    for (const u of allUsers) {
      const grant = Math.round((moneyPrintedThisTick * (u.balance / totalBal)) * 100) / 100;
      if (grant > 0.01) {
        await prisma.user.update({ where: { id: u.id }, data: { balance: { increment: grant } } });
      }
    }
  }

  // ── 5. CB Reserve Policy & Price Floor ─────────────────────────────────
  const currentReserveCount = await prisma.worm.count({ where: { ownerId: null, isForSale: false } });
  const TARGET_RESERVE_SIZE = 15;

  if (smoothedInflation > 3.0 && currentReserveCount > 5) {
    const reserveWorm = await prisma.worm.findFirst({
      where: { ownerId: null, isForSale: false, rarity: { in: [Rarity.COMMON, Rarity.RARE, Rarity.EPIC] } },
      orderBy: { hashRate: 'asc' }
    });

    if (reserveWorm) {
      const fairPrice = Math.round(reserveWorm.hashRate * 75);
      await prisma.worm.update({
        where: { id: reserveWorm.id },
        data: { isForSale: true, price: fairPrice }
      });
    }
  }
  else if (smoothedInflation <= 3.0 && (cb.bailoutFund + bailoutDelta) > 15000) {
    const maxBudget = Math.min(5000, (cb.bailoutFund + bailoutDelta) * 0.15);
    const cheapWorm = await prisma.worm.findFirst({
      where: { isForSale: true, rarity: { in: [Rarity.COMMON, Rarity.RARE, Rarity.EPIC] }, price: { not: null, lte: maxBudget } },
      orderBy: { price: 'asc' }
    });

    if (cheapWorm && cheapWorm.price) {
      const fairFloorPrice = cheapWorm.hashRate * 50;
      if (cheapWorm.price <= fairFloorPrice || currentReserveCount < TARGET_RESERVE_SIZE) {
        if (cheapWorm.ownerId) {
          await prisma.user.update({
            where: { id: cheapWorm.ownerId },
            data: { balance: { increment: cheapWorm.price } }
          });
        }
        await prisma.worm.update({
          where: { id: cheapWorm.id },
          data: { ownerId: null, isForSale: false, price: null }
        });
        bailoutDelta -= cheapWorm.price;
      }
    }
  }

  // Luxury wealth tax
  const richUsers = await prisma.user.findMany({ where: { balance: { gt: 50000 } } });
  for (const ru of richUsers) {
    const tax = Math.round(ru.balance * 0.015 * 100) / 100;
    if (tax > 0) {
      await prisma.user.update({ where: { id: ru.id }, data: { balance: { decrement: tax } } });
      bailoutDelta += tax;
    }
  }

  // Expired loans check
  const expiredLoans = await prisma.loan.findMany({
    where: { dueDate: { lt: new Date() } },
    include: { user: { include: { worms: { orderBy: { level: 'asc' }, take: 1 } } }, bank: true }
  });

  for (const loan of expiredLoans) {
    if (loan.user.worms.length > 0) {
      const wormToSeize = loan.user.worms[0];
      await prisma.worm.update({
        where: { id: wormToSeize.id },
        data: { ownerId: null, isForSale: true, price: Math.round(loan.amount * 1.2) }
      });
    } else {
      const banMinutes = 10;
      await prisma.user.update({
        where: { id: loan.userId },
        data: { bannedUntil: new Date(Date.now() + banMinutes * 60 * 1000) }
      });
    }
    await prisma.loan.delete({ where: { id: loan.id } });
  }

  const newBailoutFund = Math.max(0, cb.bailoutFund + bailoutDelta);
  const newGdp = Math.round(totalHashRate * 120 + totalMoneySupply * 0.4);

  await prisma.centralBank.update({
    where: { id: "singleton" },
    data: {
      keyRate: Math.round(newKeyRate * 100) / 100,
      bailoutFund: newBailoutFund,
      gdp: newGdp,
      totalPrinted: { increment: totalPrintedDelta },
      qeActive
    }
  });

  return { totalHashRate, moneyPrintedThisTick, smoothedInflation, newKeyRate, qeActive };
}

async function updateExchangeRates(monetary: {
  totalHashRate: number;
  moneyPrintedThisTick: number;
  smoothedInflation: number;
  qeActive: boolean;
}) {
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  if (!state || !cb) return { usd: 40, eur: 42.5, smoothedInflation: 0 };

  const BASE_USD = 40.0;
  const BASE_EUR = 42.5;

  const moneySupplyFactor = state.moneySupply > 0 ? Math.max(0.5, Math.min(3.0, state.moneySupply / 100000)) : 1.0;
  const gdpFactor = cb.gdp > 0 ? Math.max(0.4, Math.min(2.5, 500000 / cb.gdp)) : 1.0;
  const keyRateDiscount = 1.0 - (cb.keyRate - 5.0) * 0.015;

  let targetUsd = BASE_USD * moneySupplyFactor * gdpFactor * keyRateDiscount;
  if (monetary.qeActive) targetUsd *= 1.05;

  const noise = (Math.random() - 0.5) * 0.4;
  targetUsd = Math.max(5.0, Math.min(500.0, targetUsd + noise));
  const targetEur = targetUsd * 1.0625;

  const newUsd = Math.round((state.usdRate * 0.8 + targetUsd * 0.2) * 100) / 100;
  const newEur = Math.round((state.eurRate * 0.8 + targetEur * 0.2) * 100) / 100;

  const rawInflation = state.prevUsdRate > 0 ? ((newUsd - state.prevUsdRate) / state.prevUsdRate) * 100 : 0;
  const newSmoothedInflation = Math.round((state.inflationRate * 0.7 + rawInflation * 0.3) * 100) / 100;

  await prisma.systemState.update({
    where: { id: "singleton" },
    data: {
      prevUsdRate: state.usdRate,
      usdRate: newUsd,
      eurRate: newEur,
      inflationRate: newSmoothedInflation
    }
  });

  // Записуємо 1-хвилинний зріз курсу валют для високоточної аналітики
  await prisma.rateHistory.create({
    data: {
      usdRate: newUsd,
      eurRate: newEur,
      inflation: newSmoothedInflation
    }
  });

  // Очищаємо застарілі зрізи старіші 360 хвилин (6 годин постійної історії)
  const cutoff = new Date(Date.now() - 360 * 60 * 1000);
  await prisma.rateHistory.deleteMany({
    where: { createdAt: { lt: cutoff } }
  });

  return { usd: newUsd, eur: newEur, smoothedInflation: newSmoothedInflation };
}

async function spawnMarketWorms() {
  const forSaleCount = await prisma.worm.count({ where: { isForSale: true } });
  if (forSaleCount >= 10) return;

  const names = [
    "Магматичний Вектор", "Кварцовий Бур", "Титановий Прохідник",
    "Нефритовий Майнер", "Алмазний Гризлик", "Платиновий Вектор"
  ];
  const rarities = [Rarity.COMMON, Rarity.COMMON, Rarity.RARE, Rarity.RARE, Rarity.EPIC];
  const name = names[Math.floor(Math.random() * names.length)] + ` #${Math.floor(Math.random() * 900 + 100)}`;
  const rarity = rarities[Math.floor(Math.random() * rarities.length)];

  const baseHash = rarity === Rarity.COMMON ? 10 : rarity === Rarity.RARE ? 25 : 60;
  const price = baseHash * 50;

  await prisma.worm.create({
    data: { name, rarity, hashRate: baseHash, price, isForSale: true }
  });
}

async function payHashrateEarnings(usdRate: number, eurRate: number) {
  const avgRate = (usdRate + eurRate) / 2;
  const amortFactor = Math.max(0.5, 1.0 - (avgRate - 40) * 0.005);

  const activeUsers = await prisma.user.findMany({
    where: { OR: [{ bannedUntil: null }, { bannedUntil: { lt: new Date() } }] },
    include: { worms: { include: { equipment: true } }, coalition: true }
  });

  for (const u of activeUsers) {
    if (!u.worms.length) continue;
    let profit = 0;
    for (const worm of u.worms) {
      const equipBonus = worm.equipment?.bonusRate ?? 0;
      const effective = (worm.hashRate + equipBonus) * amortFactor;
      profit += effective;

      const newXp = worm.xp + 5;
      const newLevel = newXp >= worm.level * 100 ? worm.level + 1 : worm.level;
      const newHashRate = newLevel > worm.level ? Math.round(worm.hashRate * 1.1 * 10) / 10 : worm.hashRate;
      await prisma.worm.update({ where: { id: worm.id }, data: { xp: newXp, level: newLevel, hashRate: newHashRate } });
    }
    const coalitionBonus = u.coalition ? 1.05 : 1.0;
    const finalProfit = Math.round(profit * coalitionBonus * 10) / 10;
    if (finalProfit > 0) {
      await prisma.user.update({ where: { id: u.id }, data: { balance: { increment: finalProfit } } });
    }
  }
}

// ---------------------------------------------------------------------------
// NEWSPAPER article generation for ALL 5 NEWSPAPERS (with hidden fakeRatio)
// ---------------------------------------------------------------------------
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function fmt(n: number, d = 2) { return n.toFixed(d); }

async function generateNewsArticles(usd: number, eur: number, inflation: number, keyRate: number, qeActive: boolean) {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  const topUsers = await prisma.user.findMany({ orderBy: { balance: 'desc' }, take: 5, select: { username: true, balance: true } });
  const coalitions = await prisma.coalition.findMany({ orderBy: { treasury: 'desc' }, take: 3, select: { name: true, treasury: true } });

  const currency = state?.currencyName ?? 'Dirt';
  const gdp = cb ? Math.round(cb.gdp).toLocaleString('uk-UA') : '?';
  const inflSign = inflation >= 0 ? '+' : '';
  const inflTrend = inflation > 0.5 ? '📈 зростає' : inflation < -0.5 ? '📉 падає' : '➡️ стабільна';

  // Отримуємо всі 5 системних газет
  const allPapers = await prisma.newspaper.findMany({ where: { isClosed: false } });

  for (const np of allPapers) {
    // Визначаємо чи буде ця конкретна стаття ФЕЙКОМ відповідно до прихованого fakeRatio газети!
    const isFake = Math.random() < np.fakeRatio;
    const paperName = np.name || "";

    let title = "";
    let content = "";
    let category = "GENERAL";

    // 1. 🏛️ Урядовий Фінансовий Вісник (fakeRatio = 0.0)
    if (paperName.includes("Урядовий")) {
      const templates = [
        {
          title: `🏛️ Офіційний Звіт ЦБ: Облікова ставка ${fmt(keyRate, 1)}% | ВВП ${gdp} Dirt`,
          content: `Центральний Банк звітує про стан економіки: Інфляція EMA становить ${inflSign}${fmt(inflation, 2)}% (${inflTrend}). Курси валют: USD=${fmt(usd)} Dirt, EUR=${fmt(eur)} Dirt. Bailout-Фонд держави: ${Math.round(cb?.bailoutFund ?? 0).toLocaleString('uk-UA')} Dirt.`,
          category: 'CB'
        },
        {
          title: `📜 Регуляторні інструкції ЦБ щодо резервів банків (RRR 25%)`,
          content: `Урядовий регулятор нагадує комерційним банкам про обов'язкове дотримання нормативу RRR. Усі позики на 5 хвилин підлягають резервуванню для гарантії виплат депозитів.`,
          category: 'FINANCE'
        }
      ];
      const selected = pick(templates);
      title = selected.title;
      content = selected.content;
      category = selected.category;
    }
    // 2. 📰 Загальний Вісник Черв'яків (fakeRatio = 0.15)
    else if (paperName.includes("Загальний")) {
      if (isFake) {
        title = `⚠️ ЧУТКИ: Вчені черв'яки відкрили портал у Золоту Зону!`;
        content = `Неперевірені джерела повідомляють про таємничий портал на глибині 500 метрів. ЦБ утримується від коментарів.`;
        category = 'MYSTERY';
      } else {
        title = `⛏️ ЗВІТ З ШАХТ: Хешрейт майнінгу зростає!`;
        content = `Черв'яки-майнери демонструють стабільний виробіток. Усе більше бійців відвідують Військову Академію (/academy) для вишколу штурмовиків.`;
        category = 'MINING';
      }
    }
    // 3. 🍺 Підземний Поголос (fakeRatio = 0.45)
    else if (paperName.includes("Поголос")) {
      if (isFake) {
        title = `🍺 СКАНДАЛ У ТАВЕРНІ: Лідер коаліції програв у карти Казну!`;
        content = `Відвідувачі таверни "П'яний Крот" божаться, що бачили як генерал однієї з коаліцій заклав 50,000 Dirt під час гри в кості!`;
        category = 'RUMOR';
      } else {
        title = `🤝 P2P ТРЕЙД БУМ: Гравці активно обмінюються екіпіруванням`;
        content = `У підземному завулку проведено понад 20 успішних обмінів рідкісними шоломами та лазерними бурами між гравцями.`;
        category = 'TRADE';
      }
    }
    // 4. 🕵️ Тіньовий Інсайдер (fakeRatio = 0.65)
    else if (paperName.includes("Тіньовий")) {
      if (isFake) {
        title = `🕵️ ТАЄМНИЙ ЗМОВ: ЦБ таємно вивозить черв'яків зі Стратегічного Резерву!`;
        content = `Тіньові інсайдери стверджують: Резерв ЦБ спорожнів, а черв'яків таємно вивозять на закритих потягах у невідомому напрямку!`;
        category: 'CONSPIRACY';
      } else {
        title = `📈 АНАЛІЗ ТІНЬОВОГО РИНКУ: Оцінка ризиків кредитування банків`;
        content: `Незалежні аналітики оцінюють ризики неповернення 5-хвилинних позик. Банкам рекомендовано тримати підвищений резервний буфер.`;
        category: 'ANALYSIS';
      }
    }
    // 5. 🌶️ Черв'ячна Жовта Преса (fakeRatio = 0.85)
    else if (paperName.includes("Жовта")) {
      if (topUsers[0] && isFake) {
        title = `🌶️ ШОК! ${topUsers[0].username} виявився масонським клоном Володимира Попова!`;
        content: `Жовта Преса розкриває змову століття! Найбагатший гравець ${topUsers[0].username} (баланс ${Math.round(topUsers[0].balance)} Dirt) таємно друкує фальшивий Dirt у гаражі!`;
        category: 'YELLOW';
      } else {
        title = `💥 ШОКУЮЧА ІНФЛЯЦІЯ: Гроші знеціняться через 10 хвилин!`;
        content: `Ховайте черв'яків у підвали! Економічний колапс наближається, купуйте шоломи поки ціни не зросли у 100 разів!`;
        category: 'YELLOW';
      }
    }
    // Для приватних газет гравців
    else {
      title = `📰 Новий випуск видавництва "${paperName}"`;
      content = isFake ? `Чутки та сенсаційні новини від нашого анонімного джерела!` : `Перевірений аналітичний огляд подій тижня від нашої редакції.`;
    }

    if (title && content) {
      await prisma.article.create({
        data: {
          newspaperId: np.id,
          title,
          content,
          category,
          isFake
        }
      });
    }
  }

  console.log(`[News Generator] Статті згенеровано для всіх 5 газет відповідно до їх прихованого fakeRatio.`);
}

// ---------------------------------------------------------------------------
// Bootstrap & cron
// ---------------------------------------------------------------------------
console.log("🐛 Воркер ЦБ запущено. Монетарна система онлайн.");

let tickCounter = 0;

(async () => {
  await ensureEconomyInitialized();
  await ensureNewspapersExist();
  await ensureCoalitionLeaders();
})();

cron.schedule('* * * * *', async () => {
  tickCounter++;
  console.log(`\n[Tick #${tickCounter}]`);

  try {
    const monetaryResult = await runMonetaryPolicy();

    const rateResult = await updateExchangeRates({
      totalHashRate: monetaryResult?.totalHashRate ?? 0,
      moneyPrintedThisTick: monetaryResult?.moneyPrintedThisTick ?? 0,
      smoothedInflation: monetaryResult?.smoothedInflation ?? 0,
      qeActive: monetaryResult?.qeActive ?? false,
    });

    await spawnMarketWorms();
    await payHashrateEarnings(rateResult?.usd ?? 40, rateResult?.eur ?? 42.5);

    if (tickCounter % 10 === 0) {
      await spawnCommercialBanks();
    }

    await generateNewsArticles(
      rateResult?.usd ?? 40,
      rateResult?.eur ?? 42.5,
      rateResult?.smoothedInflation ?? 0,
      monetaryResult?.newKeyRate ?? 5,
      monetaryResult?.qeActive ?? false
    );
  } catch (err) {
    console.error("[Worker Error]", err);
  }
});
