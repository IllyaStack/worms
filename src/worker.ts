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
// Newspaper definitions
// ---------------------------------------------------------------------------
const NEWSPAPERS = [
  { name: "Урядовий Фінансовий Вісник", isOfficial: true,  type: 'official' as const },
  { name: "Черв'ячна Жовта Преса",     isOfficial: false, type: 'tabloid'  as const },
  { name: "Загальний Вісник Черв'яків", isOfficial: false, type: 'general'  as const },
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
  for (const np of NEWSPAPERS) {
    await prisma.newspaper.upsert({
      where: { name: np.name },
      update: {},
      create: { name: np.name, isOfficial: np.isOfficial, isClosed: false },
    });
  }
  console.log("[Init] Газети ініціалізовано.");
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
// MONETARY POLICY — Core engine
// ---------------------------------------------------------------------------
async function runMonetaryPolicy() {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  if (!cb || !state) return;

  // ── 1. Calculate real money supply ──────────────────────────────────────
  const users = await prisma.user.findMany({ select: { balance: true } });
  const banks = await prisma.bank.findMany({ select: { reserve: true, isBankrupt: true, isClosedByCB: true } });
  const coalitions = await prisma.coalition.findMany({ select: { treasury: true } });
  const bonds = await prisma.bond.findMany({ select: { amount: true } });

  const userMoney = users.reduce((s, u) => s + u.balance, 0);
  const bankReserves = banks.filter(b => !b.isBankrupt && !b.isClosedByCB).reduce((s, b) => s + b.reserve, 0);
  const coalitionMoney = coalitions.reduce((s, c) => s + c.treasury, 0);
  const frozenInBonds = bonds.reduce((s, b) => s + b.amount, 0);
  const totalMoneySupply = userMoney + bankReserves + coalitionMoney; // bonds already subtracted from balances

  // ── 2. Calculate REAL inflation rate (YoY equivalent, based on USD rate) ──
  const prevUsd = state.prevUsdRate || 40.0;
  const currUsd = state.usdRate;
  const rawInflation = prevUsd > 0 ? ((currUsd - prevUsd) / prevUsd) * 100 : 0;
  // Smoothed EMA: 70% previous + 30% new reading
  const smoothedInflation = state.inflationRate * 0.7 + rawInflation * 0.3;

  // ── 3. Automatic monetary policy reactions ───────────────────────────────
  let newKeyRate = cb.keyRate;
  let qeActive = cb.qeActive;
  let bailoutDelta = 0;
  let totalPrintedDelta = 0;
  let moneyPrintedThisTick = 0;

  // --- RULE A: Anti-inflation tightening ---
  // If inflation > 3%, raise rate by 0.3–1.2% proportionally
  if (smoothedInflation > 3.0) {
    const hike = Math.min(1.2, (smoothedInflation - 3.0) * 0.25);
    newKeyRate = Math.min(25.0, newKeyRate + hike);
    qeActive = false;
  }
  // --- RULE B: Anti-deflation easing ---
  // If inflation < -1% (deflation), cut rate and consider QE
  else if (smoothedInflation < -1.0) {
    const cut = Math.min(1.5, Math.abs(smoothedInflation) * 0.3);
    newKeyRate = Math.max(0.25, newKeyRate - cut);
    qeActive = true;
  }
  // --- RULE C: Gradual normalisation ---
  else {
    const drift = smoothedInflation > 0 ? 0.05 : -0.05;
    newKeyRate = Math.max(0.25, Math.min(25.0, newKeyRate + drift));
    qeActive = false;
  }

  // ── 4. QE — Quantitative Easing (print Dirt, distribute to players) ────────
  // Triggers when deflation < -1% OR bailout fund is very low
  if (qeActive) {
    // Print 0.5% of money supply per tick, max 5000
    moneyPrintedThisTick = Math.min(5000, Math.max(200, totalMoneySupply * 0.005));
    totalPrintedDelta += moneyPrintedThisTick;

    // Distribute proportionally to all active users
    const allUsers = await prisma.user.findMany({ select: { id: true, balance: true } });
    const totalBal = allUsers.reduce((s, u) => s + u.balance, 0) || 1;
    for (const u of allUsers) {
      const grant = Math.round((moneyPrintedThisTick * (u.balance / totalBal)) * 100) / 100;
      if (grant > 0.01) {
        await prisma.user.update({ where: { id: u.id }, data: { balance: { increment: grant } } });
      }
    }
    console.log(`[QE] Надруковано і розподілено ${moneyPrintedThisTick.toFixed(0)} Dirt серед гравців.`);
  }

  // ── 5. CB Strategic Reserve Policy (Раціональне управління резервом) ─────
  const currentReserveCount = await prisma.worm.count({
    where: { ownerId: null, isForSale: false }
  });

  const TARGET_RESERVE_SIZE = 15; // Таргетний резерв ЦБ (15 черв'яків)

  // 🔴 Сценарій 1: ІНФЛЯЦІЯ ВИСОКА (> 3.0%) → ЦБ ПРОДАЄ черв'яків із резерву (QT)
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
      console.log(`[QT Intervention] ЦБ виставив "${reserveWorm.name}" на ринок за ${fairPrice} Dirt для вилучення ліквідності.`);
    }
  }
  // 🟢 Сценарій 2: НОРМА/ДЕФЛЯЦІЯ (<= 3.0%) ТА РЕЗЕРВ МЕНШИЙ ЗА ТАРГЕТ (< 15)
  else if (smoothedInflation <= 3.0 && currentReserveCount < TARGET_RESERVE_SIZE && (cb.bailoutFund + bailoutDelta) > 25000) {
    const maxBudget = Math.min(5000, (cb.bailoutFund + bailoutDelta) * 0.1);

    const cheapWorm = await prisma.worm.findFirst({
      where: {
        isForSale: true,
        rarity: { in: [Rarity.COMMON, Rarity.RARE, Rarity.EPIC] },
        price: { not: null, lte: maxBudget }
      },
      orderBy: { price: 'asc' } // Купує найвигіднішого, а не бездумно найдорожчого
    });

    if (cheapWorm && cheapWorm.price) {
      const fairCap = cheapWorm.hashRate * 90;
      if (cheapWorm.price <= fairCap || cheapWorm.rarity === Rarity.COMMON) {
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
        console.log(`[CB Reserve] Раціонально куплено "${cheapWorm.name}" (${cheapWorm.rarity}) за ${cheapWorm.price} Dirt. (Резерв: ${currentReserveCount + 1}/${TARGET_RESERVE_SIZE})`);
      }
    }
  }

  // ── 6. Luxury wealth tax (>50,000 Dirt) ─────────────────────────────────
  const richUsers = await prisma.user.findMany({ where: { balance: { gt: 50000 } }, select: { id: true, balance: true } });
  let taxCollected = 0;
  for (const u of richUsers) {
    const excess = u.balance - 50000;
    const tax = Math.round(excess * 0.015 * 100) / 100;
    if (tax > 0) {
      await prisma.user.update({ where: { id: u.id }, data: { balance: { decrement: tax } } });
      taxCollected += tax;
    }
  }
  bailoutDelta += taxCollected;

  // ── 7. Required Reserve Ratio enforcement ───────────────────────────────
  const rrr = cb.reserveRatio / 100;
  const allBanks = await prisma.bank.findMany({ include: { loans: true } });
  for (const bank of allBanks) {
    if (bank.isBankrupt || bank.isClosedByCB) continue;
    const totalLent = bank.loans.reduce((s, l) => s + l.amount, 0);
    const minReserve = totalLent * rrr;
    if (bank.reserve < 1000) {
      await prisma.bank.update({ where: { id: bank.id }, data: { isBankrupt: true } });
      await prisma.news.create({
        data: {
          title: `🏚️ Банк "${bank.name}" визнано банкрутом!`,
          content: `Резерви банку впали нижче 1,000 Dirt. ЦБ відкликав ліцензію банку.`,
          category: "BANK"
        }
      });
    } else if (bank.reserve < minReserve) {
      console.log(`[RRR] Банк "${bank.name}" не дотримується нормативу резервів (${bank.reserve.toFixed(0)} < ${minReserve.toFixed(0)})`);
    }
  }

  // ── 8. Bond maturity payouts (Фінансовий патч: виплати з Bailout Fund) ───
  const maturedBonds = await prisma.bond.findMany({ where: { dueDate: { lt: new Date() } } });
  for (const bond of maturedBonds) {
    const payout = Math.round(bond.amount * (1 + bond.interestRate / 100));
    await prisma.user.update({ where: { id: bond.userId }, data: { balance: { increment: payout } } });
    await prisma.bond.delete({ where: { id: bond.id } });
    // Віднімаємо ПОВНУ виплату (principal + 12% прибутку) з резерву ЦБ!
    bailoutDelta -= payout;
  }

  // ── 9. Overdue loan enforcement ──────────────────────────────────────────
  const overdueLoans = await prisma.loan.findMany({
    where: { dueDate: { lt: new Date() } },
    include: { user: { include: { worms: { take: 1 } } } }
  });
  for (const loan of overdueLoans) {
    if (loan.user.worms.length > 0) {
      const worm = loan.user.worms[0];
      await prisma.worm.update({ where: { id: worm.id }, data: { ownerId: null, isForSale: false, price: null } });
      await prisma.news.create({
        data: {
          title: `⚖️ ЦБ конфіскував черв'яка за борги!`,
          content: `Гравець "${loan.user.username}" не погасив кредит вчасно. ЦБ конфіскував "${worm.name}" до резервного фонду.`,
          category: "CB"
        }
      });
    } else {
      await prisma.user.update({ where: { id: loan.userId }, data: { bannedUntil: new Date(Date.now() + 5 * 60 * 1000) } });
    }
    await prisma.loan.delete({ where: { id: loan.id } });
  }

  // ── 10. CB Reserve Worm Mining Yield (Черв'яки з резерву добувають Dirt для ЦБ) ──
  const cbReserveWorms = await prisma.worm.findMany({ where: { ownerId: null, isForSale: false } });
  const reserveHashRate = cbReserveWorms.reduce((s, w) => s + w.hashRate, 0);
  const reserveMiningYield = Math.round(reserveHashRate * 10) / 10;
  bailoutDelta += reserveMiningYield; // Черв'яки ЦБ видобувають Dirt прямо у Bailout Fund!

  const wormReserveValue = cbReserveWorms.reduce((s, w) => s + w.hashRate * 150, 0);
  const allWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
  const totalHashRate = allWorms.reduce((s, w) => s + w.hashRate, 0);
  const newGdp = Math.round(totalMoneySupply + wormReserveValue + (cb.bailoutFund + bailoutDelta) + totalHashRate * 200);

  // ── 11. Persist CB state ─────────────────────────────────────────────────
  await prisma.centralBank.update({
    where: { id: "singleton" },
    data: {
      keyRate: Math.round(newKeyRate * 100) / 100,
      gdp: newGdp,
      qeActive,
      bailoutFund: { increment: bailoutDelta },
      totalPrinted: { increment: totalPrintedDelta }
    }
  });

  return { totalHashRate, totalMoneySupply, smoothedInflation, newKeyRate, qeActive, moneyPrintedThisTick };
}

// ---------------------------------------------------------------------------
// EXCHANGE RATES — driven by monetary fundamentals
// ---------------------------------------------------------------------------
async function updateExchangeRates(params: {
  totalHashRate: number;
  moneyPrintedThisTick: number;
  smoothedInflation: number;
  qeActive: boolean;
}) {
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  if (!state) return;

  let usd = state.usdRate;
  let eur = state.eurRate;
  const prevUsd = usd;

  // Base market noise
  const noise = () => (Math.random() - 0.5) * 1.2;

  // Supply pressure: more worms mining = more Dirt = weaker Dirt
  const supplyPressure = (params.totalHashRate / 500) * 0.15;

  // QE weakens currency (more money printed = worth less)
  const qePressure = params.qeActive ? params.moneyPrintedThisTick * 0.002 : 0;

  usd = Math.max(15.0, usd + noise() + supplyPressure + qePressure);
  eur = Math.max(16.0, eur + noise() * 0.9 + supplyPressure * 1.02 + qePressure * 0.95);

  // Check for hyperinflation → denomination
  let currencyName = state.currencyName;
  let currencyVersion = state.currencyVersion;
  if (usd > 150.0) {
    currencyVersion += 1;
    currencyName = `Dirt v${currencyVersion}.0`;
    usd = 40.0;
    eur = 42.5;
    const allU = await prisma.user.findMany();
    for (const u of allU) {
      await prisma.user.update({ where: { id: u.id }, data: { balance: Math.max(10, Math.floor(u.balance / 10)) } });
    }
    await prisma.news.create({
      data: {
        title: `💥 ДЕНОМІНАЦІЯ ВАЛЮТИ! Dirt → ${currencyName}`,
        content: `Центральний Банк провів деномінацію через гіперінфляцію. Усі баланси поділено на 10. Нова валюта: ${currencyName}.`,
        category: "CB"
      }
    });
  }

  // Inflation rate = tick-over-tick change annualized
  const tickInflation = prevUsd > 0 ? ((usd - prevUsd) / prevUsd) * 100 : 0;
  const smoothedInflation = state.inflationRate * 0.7 + tickInflation * 0.3;

  // Total user+bank money supply for display
  const users = await prisma.user.findMany({ select: { balance: true } });
  const banks = await prisma.bank.findMany({ select: { reserve: true } });
  const moneySupply = users.reduce((s, u) => s + u.balance, 0) + banks.reduce((s, b) => s + b.reserve, 0);

  await prisma.systemState.upsert({
    where: { id: "singleton" },
    update: { usdRate: usd, eurRate: eur, prevUsdRate: prevUsd, inflationRate: smoothedInflation, moneySupply, currencyName, currencyVersion },
    create: { id: "singleton", usdRate: usd, eurRate: eur, prevUsdRate: prevUsd, inflationRate: smoothedInflation, moneySupply, currencyName, currencyVersion }
  });

  return { usd, eur, smoothedInflation };
}

// ---------------------------------------------------------------------------
// MARKET — spawn new worms
// ---------------------------------------------------------------------------
async function spawnMarketWorms() {
  // Remove stale lots (> 30 min, except BOSS)
  const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
  await prisma.worm.deleteMany({
    where: { ownerId: null, isForSale: true, rarity: { not: Rarity.BOSS }, createdAt: { lt: thirtyMinsAgo } }
  });

  const prefixes = ["Кібер", "Кристалічний", "Атомний", "Магматичний", "Квантовий", "Титановий", "Нано", "Алхімічний", "Неоновий", "Тіньовий"];
  const bases = ["Алмазогриз", "Вектор", "Глибиноз", "Рихлитель", "Шахтар 3000", "Дриль", "Спектр"];
  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

  const newWorms = [];
  for (let i = 0; i < 3; i++) {
    const r = Math.random();
    let rarity: Rarity, hashRate: number, price: number;
    if (r > 0.96)      { rarity = Rarity.ANICHKIN;     hashRate = 0.1; price = 50000; }
    else if (r > 0.91) { rarity = Rarity.CHARLIE_KIRKA; hashRate = 0;   price = 12000; }
    else if (r > 0.78) { rarity = Rarity.LEGENDARY;    hashRate = Math.round((45 + Math.random()*45)*10)/10; price = Math.round(hashRate*120); }
    else if (r > 0.52) { rarity = Rarity.EPIC;         hashRate = Math.round((12 + Math.random()*13)*10)/10; price = Math.round(hashRate*90); }
    else if (r > 0.25) { rarity = Rarity.RARE;         hashRate = Math.round((4  + Math.random()*4 )*10)/10; price = Math.round(hashRate*70); }
    else               { rarity = Rarity.COMMON;        hashRate = Math.round((1  + Math.random()*2 )*10)/10; price = Math.round(hashRate*50); }

    const name = rarity === Rarity.CHARLIE_KIRKA ? `Чарлі Кирка #${Math.floor(Math.random()*999)}`
                : rarity === Rarity.ANICHKIN      ? `Особливий Анічкін #${Math.floor(Math.random()*999)}`
                : `${pick(prefixes)} ${pick(bases)} #${Math.floor(Math.random()*999)}`;

    newWorms.push({ name, rarity, hashRate, price, isForSale: true, ownerId: null });
  }
  await prisma.worm.createMany({ data: newWorms });
}

// ---------------------------------------------------------------------------
// HASHRATE EARNINGS — pay players
// ---------------------------------------------------------------------------
async function payHashrateEarnings(usdRate: number, eurRate: number) {
  const avgRate = (usdRate + eurRate) / 2;
  // Higher exchange rate = Dirt more plentiful = slight amortization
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

      // XP & leveling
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
// NEWSPAPER article generation (every 3 ticks)
// ---------------------------------------------------------------------------
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function fmt(n: number, d = 2) { return n.toFixed(d); }

async function generateNewsArticles(usd: number, eur: number, inflation: number, keyRate: number, qeActive: boolean) {
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
  const topUsers = await prisma.user.findMany({ orderBy: { balance: 'desc' }, take: 5, select: { username: true, balance: true } });
  const coalitions = await prisma.coalition.findMany({ orderBy: { treasury: 'desc' }, take: 3, select: { name: true, treasury: true } });
  const marketWorms = await prisma.worm.findMany({ where: { isForSale: true, ownerId: null }, orderBy: { price: 'desc' }, take: 3, select: { name: true, rarity: true, price: true } });

  const currency = state?.currencyName ?? 'Dirt';
  const gdp = cb ? Math.round(cb.gdp).toLocaleString('uk-UA') : '?';
  const inflSign = inflation >= 0 ? '+' : '';
  const inflTrend = inflation > 0.5 ? '📈 зростає' : inflation < -0.5 ? '📉 падає' : '➡️ стабільна';

  const [officialNp, tabloidNp, generalNp] = await Promise.all([
    prisma.newspaper.findUnique({ where: { name: "Урядовий Фінансовий Вісник" } }),
    prisma.newspaper.findUnique({ where: { name: "Черв'ячна Жовта Преса" } }),
    prisma.newspaper.findUnique({ where: { name: "Загальний Вісник Черв'яків" } }),
  ]);
  if (!officialNp || !tabloidNp || !generalNp) return;

  // --- Official CB paper ---
  const officialTemplates = [
    {
      title: `ЦБ: Ставка ${fmt(keyRate, 1)}% | Інфляція ${inflSign}${fmt(inflation, 2)}% | ${inflTrend}`,
      content: `Центральний Банк підтверджує облікову ставку ${fmt(keyRate, 1)}%. Поточний рівень інфляції: ${inflSign}${fmt(inflation, 2)}% (${inflTrend}). `
        + `Курс: 1 USD = ${fmt(usd)} ${currency}, 1 EUR = ${fmt(eur)} ${currency}. ВВП: ${gdp} ${currency}.`
        + (qeActive ? ` ⚠️ ЦБ активував програму кількісного пом'якшення (QE) — в економіку закачуються нові Dirt!` : ''),
      category: 'CB',
    },
    {
      title: `Монетарний Огляд ЦБ: ${qeActive ? 'QE активовано' : 'Стандартний режим'}`,
      content: `Ключова ставка: ${fmt(keyRate, 1)}%. Грошова маса ${state?.moneySupply ? Math.round(state.moneySupply).toLocaleString('uk-UA') + ' ' + currency : 'н/д'}. `
        + `Загальний надрукований обсяг ЦБ: ${cb?.totalPrinted ? Math.round(cb.totalPrinted).toLocaleString('uk-UA') + ' ' + currency : '0'}. `
        + `Норматив резервів банків (RRR): ${cb?.reserveRatio ?? 25}%. Інфляція: ${inflTrend}.`,
      category: 'FINANCE',
    },
    {
      title: `Аналіз: чому ${currency} ${inflation > 0 ? 'слабшає' : 'зміцнюється'}?`,
      content: `Тиск на курс ${currency}: інфляція ${inflSign}${fmt(inflation, 2)}%. `
        + (inflation > 2 ? `Висока емісія та зростаючий хешрейт тиснуть на курс. ЦБ підвищує ставки для стримування.` :
           inflation < -1 ? `Дефляційний тиск. ЦБ розглядає програму QE для підтримки економіки.` :
           `Інфляція у нормі. Монетарна політика залишається незмінною.`),
      category: 'ANALYSIS',
    },
  ];
  await prisma.article.create({ data: { newspaperId: officialNp.id, ...pick(officialTemplates), isFake: false } });

  // --- Tabloid ---
  const tabloidPool: { title: string; content: string; category: string; isFake: boolean }[] = [];
  if (topUsers[0]) {
    const richest = topUsers[0];
    tabloidPool.push(pick([
      {
        title: `СКАНДАЛ! ${richest.username} таємно скупив усіх черв'яків!`,
        content: `Джерела Жовтої Преси повідомляють: ${richest.username} (баланс ${fmt(richest.balance, 0)} ${currency}) поглинає ринок. ЦБ мовчить!`,
        category: 'YELLOW', isFake: true,
      },
      {
        title: `${richest.username} — таємний агент ЦБ?`,
        content: `Анонімне джерело стверджує, що ${richest.username} контролює ${fmt(richest.balance, 0)} ${currency} і є номінальним власником резервних черв'яків ЦБ. Ми дізнаємося правду!`,
        category: 'YELLOW', isFake: Math.random() > 0.4,
      },
    ]));
  }
  if (inflation > 5) {
    tabloidPool.push({
      title: `⚠️ ШОКУЮЧЕ: ${currency} знецінюється! Ховайте черв'яків у матраци!`,
      content: `Інфляція ${fmt(inflation, 1)}% вже ЗАНАДТО! Купуйте черв'яків поки вони дешеві — завтра може бути пізно!`,
      category: 'YELLOW', isFake: false,
    });
  }
  if (tabloidPool.length === 0) {
    tabloidPool.push({ title: `Черв'яки залякані! Щось наближається...`, content: `Анонімний чорв'як: "Воно наближається". ЦБ мовчить.`, category: 'YELLOW', isFake: true });
  }
  for (const art of tabloidPool) {
    await prisma.article.create({ data: { newspaperId: tabloidNp.id, ...art } });
  }

  // --- General herald ---
  const generalPool: { title: string; content: string; category: string }[] = [];
  if (marketWorms.length) {
    const listings = marketWorms.map(w => `"${w.name}" (${w.rarity}) — ${w.price} ${currency}`).join(', ');
    generalPool.push({ title: `Ринок: нові лоти`, content: `На ринку: ${listings}. Курс USD = ${fmt(usd)}, EUR = ${fmt(eur)}.`, category: 'FINANCE' });
  }
  if (topUsers.length) {
    const leaders = topUsers.slice(0, 3).map((u, i) => `${i+1}. ${u.username} — ${fmt(u.balance, 0)} ${currency}`).join('; ');
    generalPool.push({ title: `Рейтинг гравців тижня`, content: `Лідери: ${leaders}. Продовжуйте нарощувати хешрейт!`, category: 'ANALYSIS' });
  }
  if (coalitions.length) {
    generalPool.push({ title: `Огляд коаліцій`, content: coalitions.map(c => `"${c.name}": ${Math.round(c.treasury).toLocaleString('uk-UA')} ${currency}`).join(' | '), category: 'ANALYSIS' });
  }
  if (!generalPool.length) {
    generalPool.push({ title: `Економіка черв'яків: підсумки`, content: `Ставка: ${fmt(keyRate, 1)}%. USD=${fmt(usd)}, EUR=${fmt(eur)}. ВВП: ${gdp} ${currency}.`, category: 'FINANCE' });
  }
  for (const art of generalPool) {
    await prisma.article.create({ data: { newspaperId: generalNp.id, ...art, isFake: false } });
  }

  console.log(`[News] Статті згенеровано. Інфляція: ${inflSign}${fmt(inflation, 2)}%, Ставка: ${fmt(keyRate, 1)}%, QE: ${qeActive}`);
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
    // Step 1: Monetary policy (rate adjustments, QE, taxes, loans)
    const monetaryResult = await runMonetaryPolicy();

    // Step 2: Exchange rates (updated based on money supply & QE)
    const rateResult = await updateExchangeRates({
      totalHashRate: monetaryResult?.totalHashRate ?? 0,
      moneyPrintedThisTick: monetaryResult?.moneyPrintedThisTick ?? 0,
      smoothedInflation: monetaryResult?.smoothedInflation ?? 0,
      qeActive: monetaryResult?.qeActive ?? false,
    });

    // Step 3: Spawn market worms
    await spawnMarketWorms();

    // Step 4: Pay players for hashrate
    await payHashrateEarnings(rateResult?.usd ?? 40, rateResult?.eur ?? 42.5);

    // Step 5: Generate newspaper articles every 3 ticks
    if (tickCounter % 3 === 0) {
      await generateNewsArticles(
        rateResult?.usd ?? 40,
        rateResult?.eur ?? 42.5,
        rateResult?.smoothedInflation ?? 0,
        monetaryResult?.newKeyRate ?? 5,
        monetaryResult?.qeActive ?? false
      );
    }
  } catch (err) {
    console.error("[Worker Error]", err);
  }
});
