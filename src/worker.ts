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
  {
    name: "Урядовий Фінансовий Вісник",
    isOfficial: true,
    type: 'official' as const,
  },
  {
    name: "Черв'ячна Жовта Преса",
    isOfficial: false,
    type: 'tabloid' as const,
  },
  {
    name: "Загальний Вісник Черв'яків",
    isOfficial: false,
    type: 'general' as const,
  },
];

// ---------------------------------------------------------------------------
// Startup helpers
// ---------------------------------------------------------------------------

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

/** Create the three canonical newspapers if they don't exist yet. */
async function ensureNewspapersExist() {
  for (const np of NEWSPAPERS) {
    await prisma.newspaper.upsert({
      where: { name: np.name },
      update: {},
      create: {
        name: np.name,
        isOfficial: np.isOfficial,
        isClosed: false,
      },
    });
  }
  console.log("Газети перевірено / ініціалізовано.");
}

// ---------------------------------------------------------------------------
// Rate / supply update
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Central Bank audit cycle
// ---------------------------------------------------------------------------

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
    const name = rarity === Rarity.CHARLIE_KIRKA
      ? `Чарлі Кирка #${Math.floor(Math.random() * 999)}`
      : rarity === Rarity.ANICHKIN
      ? `Особливий Анічкін #${Math.floor(Math.random() * 999)}`
      : `${namePrefix} ${nameBase} #${Math.floor(Math.random() * 999)}`;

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

// ---------------------------------------------------------------------------
// Newspaper article generation (every 3 ticks)
// ---------------------------------------------------------------------------

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function fmt(n: number, decimals = 2) {
  return n.toFixed(decimals);
}

async function generateNewsArticles() {
  // ── Fetch live data ──────────────────────────────────────────────────────
  const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
  const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });

  const topUsers = await prisma.user.findMany({
    orderBy: { balance: 'desc' },
    take: 5,
    select: { username: true, balance: true, coalitionId: true },
  });

  const coalitions = await prisma.coalition.findMany({
    orderBy: { treasury: 'desc' },
    take: 3,
    select: { name: true, treasury: true },
  });

  const marketWorms = await prisma.worm.findMany({
    where: { isForSale: true, ownerId: null },
    orderBy: { price: 'desc' },
    take: 3,
    select: { name: true, rarity: true, price: true },
  });

  const keyRate = cb ? fmt(cb.keyRate) : '?';
  const gdp = cb ? Math.round(cb.gdp).toLocaleString('uk-UA') : '?';
  const usd = state ? fmt(state.usdRate) : '?';
  const eur = state ? fmt(state.eurRate) : '?';
  const currency = state ? state.currencyName : 'Dirt';

  // ── Lookup newspaper IDs ─────────────────────────────────────────────────
  const [officialNp, tabloidNp, generalNp] = await Promise.all([
    prisma.newspaper.findUnique({ where: { name: "Урядовий Фінансовий Вісник" } }),
    prisma.newspaper.findUnique({ where: { name: "Черв'ячна Жовта Преса" } }),
    prisma.newspaper.findUnique({ where: { name: "Загальний Вісник Черв'яків" } }),
  ]);

  if (!officialNp || !tabloidNp || !generalNp) {
    console.warn("Одну або більше газет не знайдено — пропускаємо генерацію.");
    return;
  }

  // ── 1. Урядовий Фінансовий Вісник — офіційна фінансова / CB стаття ──────
  const officialTemplates = [
    {
      title: `Рада ЦБ оголошує облікову ставку: ${keyRate}%`,
      content: `Центральний Банк Черв'яків сьогодні підтвердив облікову ставку на рівні ${keyRate}%. `
        + `Курс 1 ${currency} до USD: ${usd}, EUR: ${eur}. ВВП економіки оцінюється у ${gdp} ${currency}. `
        + `Регулятор закликає суб'єктів ринку дотримуватись фінансової дисципліни.`,
      category: 'CB',
    },
    {
      title: `Макроекономічний огляд: ВВП ${gdp} ${currency}`,
      content: `За результатами аудиту ЦБ зафіксував сукупний ВВП на позначці ${gdp} ${currency}. `
        + `Обмінний курс: USD = ${usd} ${currency}, EUR = ${eur} ${currency}. `
        + `Ключова ставка залишається на рівні ${keyRate}%.`,
      category: 'FINANCE',
    },
    {
      title: `Облікова ставка ЦБ: ${keyRate}% — що це означає для позичальників?`,
      content: `Чергове засідання Центрального Банку закінчилося затвердженням ставки ${keyRate}%. `
        + `Аналітики прогнозують вплив на ринок кредитування. `
        + `Курс валют: 1 USD = ${usd} ${currency}, 1 EUR = ${eur} ${currency}.`,
      category: 'ANALYSIS',
    },
  ];

  const officialArticle = pick(officialTemplates);

  // add optional CB bailout note
  if (cb && cb.bailoutFund > 50000) {
    officialArticle.content += ` Фонд стабілізації ЦБ складає ${Math.round(cb.bailoutFund).toLocaleString('uk-UA')} ${currency}.`;
  }

  await prisma.article.create({
    data: {
      newspaperId: officialNp.id,
      title: officialArticle.title,
      content: officialArticle.content,
      category: officialArticle.category,
      isFake: false,
    },
  });

  // ── 2. Черв'ячна Жовта Преса — таблоїд / пліткарство ───────────────────
  const tabloidArticles: { title: string; content: string; category: string; isFake: boolean }[] = [];

  if (topUsers.length > 0) {
    const richest = topUsers[0];
    const tabloidTitles = [
      `СКАНДАЛ! ${richest.username} таємно скупив усіх черв'яків на ринку!`,
      `Хто такий ${richest.username}? Нам вдалося дізнатися ПРАВДУ!`,
      `${richest.username} — багатій чи шахрай? Інсайдери шокують!`,
      `Шок-контент: ${richest.username} має ${fmt(richest.balance, 0)} ${currency} — і не ділиться!`,
    ];
    const tabloidContents = [
      `Наше джерело з надр ринку стверджує, що ${richest.username} (баланс: ${fmt(richest.balance, 0)} ${currency}) `
        + `таємно скуповує елітних черв'яків. Відповідь ЦБ — мовчання. Читайте лише у нас!`,
      `Сьогодні вночі ${richest.username} помічений поблизу підземних ринків. `
        + `Джерела Жовтої Преси повідомляють: гаманець — ${fmt(richest.balance, 0)} ${currency}. Збіг? Не думаємо.`,
      `Ексклюзив! ${richest.username} схожий на того самого гравця, якого боялись усі. `
        + `Його статки — ${fmt(richest.balance, 0)} ${currency}. Місто гудить.`,
    ];
    tabloidArticles.push({
      title: pick(tabloidTitles),
      content: pick(tabloidContents),
      category: 'YELLOW',
      isFake: Math.random() > 0.4,
    });
  }

  if (coalitions.length > 0) {
    const topCoal = coalitions[0];
    tabloidArticles.push({
      title: `Коаліція "${topCoal.name}" захопила ВЕСЬ ринок? Вони вже зібрали ${Math.round(topCoal.treasury).toLocaleString('uk-UA')} ${currency}!`,
      content: `Наші репортери засвідчили: коаліція "${topCoal.name}" контролює ${Math.round(topCoal.treasury).toLocaleString('uk-UA')} ${currency}. `
        + `Чи не забагато влади для однієї групи черв'яків? Залишайтеся з нами!`,
      category: 'YELLOW',
      isFake: Math.random() > 0.5,
    });
  }

  if (marketWorms.length > 0) {
    const worm = marketWorms[0];
    tabloidArticles.push({
      title: `На ринку з'явився ${worm.rarity} черв'як за ${worm.price} ${currency} — це законно?!`,
      content: `Черв'як "${worm.name}" рідкісності ${worm.rarity} виставлений за шалену ціну ${worm.price} ${currency}. `
        + `Чи маніпулює ЦБ цінами? Чи існує секретне картельне угруповання? ЧИТАЙТЕ ТІЛЬКИ У НАС!`,
      category: 'YELLOW',
      isFake: true,
    });
  }

  // If no gossip material, use a filler
  if (tabloidArticles.length === 0) {
    tabloidArticles.push({
      title: `Черв'яки ховаються від сонця! Чи це знак апокаліпсису?`,
      content: `Анонімний черв'як повідомив нам: "Воно наближається". ЦБ мовчить. Жовта Преса — ні!`,
      category: 'YELLOW',
      isFake: true,
    });
  }

  for (const art of tabloidArticles) {
    await prisma.article.create({
      data: {
        newspaperId: tabloidNp.id,
        title: art.title,
        content: art.content,
        category: art.category,
        isFake: art.isFake,
      },
    });
  }

  // ── 3. Загальний Вісник Черв'яків — загальний ринок / гравці ────────────
  const generalArticles: { title: string; content: string; category: string }[] = [];

  // Market overview
  if (marketWorms.length > 0) {
    const listings = marketWorms.map(w => `"${w.name}" (${w.rarity}) — ${w.price} ${currency}`).join(', ');
    generalArticles.push({
      title: `Ринкові новини: нові лоти з'явились на аукціоні`,
      content: `На ринку сьогодні доступні наступні черв'яки: ${listings}. `
        + `Курс USD: ${usd} ${currency}, EUR: ${eur} ${currency}. Встигніть придбати!`,
      category: 'FINANCE',
    });
  }

  // Leaderboard article
  if (topUsers.length > 0) {
    const leaders = topUsers.slice(0, 3).map((u, i) => `${i + 1}. ${u.username} — ${fmt(u.balance, 0)} ${currency}`).join('; ');
    generalArticles.push({
      title: `Рейтинг гравців: хто найбагатший черв'як цього тижня?`,
      content: `Поточний рейтинг найбагатших мешканців підземелля: ${leaders}. `
        + `Ринок живе, конкуренція зростає. Чи зможеш ти потрапити до топу?`,
      category: 'ANALYSIS',
    });
  }

  // Coalition treasury article
  if (coalitions.length > 0) {
    const coalText = coalitions.map(c => `"${c.name}" (${Math.round(c.treasury).toLocaleString('uk-UA')} ${currency})`).join(', ');
    generalArticles.push({
      title: `Огляд коаліцій: найпотужніші союзи черв'яків`,
      content: `Найбагатші коаліції підземного світу: ${coalText}. `
        + `Колективні зусилля дозволяють акумулювати значні кошти. Приєднуйся до коаліції або створи свою!`,
      category: 'ANALYSIS',
    });
  }

  // Economy filler if nothing else
  if (generalArticles.length === 0) {
    generalArticles.push({
      title: `Економіка черв'яків: підсумки дня`,
      content: `Ставка ЦБ: ${keyRate}%. Курс: USD = ${usd}, EUR = ${eur}. ВВП: ${gdp} ${currency}. Ринок стабільний.`,
      category: 'FINANCE',
    });
  }

  for (const art of generalArticles) {
    await prisma.article.create({
      data: {
        newspaperId: generalNp.id,
        title: art.title,
        content: art.content,
        category: art.category,
        isFake: false,
      },
    });
  }

  console.log(`[News] Згенеровано статті для всіх 3 газет.`);
}

// ---------------------------------------------------------------------------
// Bootstrap & cron
// ---------------------------------------------------------------------------

console.log("Воркер запущено. Очищення застарілих лотів та ротація...");

ensureEconomyInitialized();
ensureNewspapersExist();

let tickCounter = 0;

cron.schedule('* * * * *', async () => {
  tickCounter++;

  const { currentUsd, currentEur, totalSupplyRate } = await updateRatesAndSupply();
  await runCentralBankAuditCycle(currentUsd, currentEur, totalSupplyRate);

  // Generate newspaper articles every 3 ticks (≈ every 3 minutes)
  if (tickCounter % 3 === 0) {
    await generateNewsArticles();
  }
});
