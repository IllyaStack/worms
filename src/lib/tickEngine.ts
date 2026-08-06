import { prisma } from "@/lib/prisma";

import { ensureGovernmentAndElections, applyDecreeEffects, calculateApprovalRating, processParliamentSeats, processParliamentBills, processPetitions } from "@/lib/presidentEngine";
import { processCentralBankTick } from "@/lib/cbEngine";

let isTicking = false;
let lastMarketSpawnTime = 0;

// Функція ініціалізації та поповнення Зовнішніх Держав (США та ЄС)
async function ensureForeignEconomiesAndContracts() {
  try {
    await prisma.foreignEconomy.upsert({
      where: { id: "US" },
      update: {},
      create: {
        id: "US",
        name: "Сполучені Штати Кротів (US Federation)",
        currency: "USD",
        exchangeRate: 40.0,
        interestRate: 4.5,
        reserveBalance: 2500000
      }
    });

    await prisma.foreignEconomy.upsert({
      where: { id: "EU" },
      update: {},
      create: {
        id: "EU",
        name: "Європейський Союз Землерийок (EU Union)",
        currency: "EUR",
        exchangeRate: 42.5,
        interestRate: 3.5,
        reserveBalance: 3100000
      }
    });

    const activeContractsCount = await prisma.exportContract.count({ where: { isCompleted: false } });
    if (activeContractsCount < 6) {
      const needed = 6 - activeContractsCount;
      const contractTemplates = [
        { foreignId: "US", title: "🏗️ Інфраструктура Вашингтона", desc: "Потрібно 40,000 Dirt для будівництва підземної метрополії.", reqDirt: 40000, reqWorms: 0, rewardCurr: "USD", rewardAmt: 1000 },
        { foreignId: "US", title: "🪖 Військовий Гарнізон Пентагону", desc: "Закуповуємо 2 черв'яків-штурмовиків для фортифікації кордону.", reqDirt: 10000, reqRole: "ATTACKER", reqWorms: 2, rewardCurr: "USD", rewardAmt: 1500 },
        { foreignId: "EU", title: "🌿 Зелена Енергетика Брюсселя", desc: "Постачання 35,000 Dirt для екологічного відновлення ґрунту.", reqDirt: 35000, reqWorms: 0, rewardCurr: "EUR", rewardAmt: 850 },
        { foreignId: "EU", title: "⛏️ Шахтарський Десант у Альпах", desc: "Потрібно 3 черв'яка-майнера для розробки платинових жил.", reqDirt: 5000, reqRole: "MINER", reqWorms: 3, rewardCurr: "EUR", rewardAmt: 1800 },
        { foreignId: "US", title: "🚀 Стратегічний Резерв США", desc: "Закуповуємо 60,000 Dirt у державний резерв штату Техас.", reqDirt: 60000, reqWorms: 0, rewardCurr: "USD", rewardAmt: 1500 },
        { foreignId: "EU", title: "🛡️ Оборонний Щит Берліна", desc: "Закуповуємо 2 черв'яка-захисника для оборонного бастіону.", reqDirt: 15000, reqRole: "DEFENDER", reqWorms: 2, rewardCurr: "EUR", rewardAmt: 1400 },
      ];

      for (let i = 0; i < needed; i++) {
        const tpl = contractTemplates[i % contractTemplates.length];
        await prisma.exportContract.create({
          data: {
            foreignId: tpl.foreignId,
            title: tpl.title,
            description: tpl.desc,
            requiredDirt: tpl.reqDirt,
            requiredRole: tpl.reqRole || null,
            requiredWormsCount: tpl.reqWorms || 0,
            rewardCurrency: tpl.rewardCurr,
            rewardAmount: tpl.rewardAmt
          }
        });
      }
    }
  } catch (e) {
    console.error("[Foreign Economies Error]", e);
  }
}

// Спавн 3 нових черв'яків на ринку кожні 15 секунд!
export async function spawnMarketWormsIfNeeded() {
  const now = Date.now();
  if (now - lastMarketSpawnTime < 15000) return;
  lastMarketSpawnTime = now;

  try {
    await ensureGovernmentAndElections();
    await processCentralBankTick();
    // Оновлюємо ціну унікального черв'яка Володимира / Анічкіна до 1,000,000,000 Dirt!
    await prisma.worm.updateMany({
      where: {
        OR: [
          { rarity: "ANICHKIN" },
          { name: { contains: "Володимир" } },
          { name: { contains: "Анічкін" } }
        ]
      },
      data: { price: 1000000000 }
    }).catch(() => {});

    const marketWormsCount = await prisma.worm.count({ where: { isForSale: true, ownerId: null } });
    if (marketWormsCount < 100) {
      const roles = ["MINER", "ATTACKER", "DEFENDER", "SCOUT"];
      const namePrefixes = ["🪱 Гірський", "⚡ Кварцовий", "🛡️ Броньований", "🔥 Лавовий", "💎 Алмазний", "🌪️ Швидкісний", "⚔️ Бойовий", "🔮 Ефірний", "🦾 Кібер-"];
      const nameTypes = ["Бурильник", "Магнат", "Жнець", "Титан", "Кріт", "Страж", "Штурмовик", "Стратег", "Сапер"];

      // Створюємо РІВНО 20 НОВИХ ЧЕРВ'ЯКІВ за раз!
      for (let i = 0; i < 20; i++) {
        const randNum = Math.random();
        let randRarity = "COMMON";
        if (randNum > 0.95) randRarity = "LEGENDARY";
        else if (randNum > 0.85) randRarity = "EPIC";
        else if (randNum > 0.60) randRarity = "RARE";
        
        const randRole = roles[Math.floor(Math.random() * roles.length)];

        const baseHash = randRarity === "COMMON" ? 15 : randRarity === "RARE" ? 35 : randRarity === "EPIC" ? 75 : 150;
        const baseAtk = randRole === "ATTACKER" ? baseHash * 1.5 : baseHash * 0.5;
        const baseDef = randRole === "DEFENDER" ? baseHash * 1.8 : baseHash * 0.6;
        const baseSpeed = randRole === "SCOUT" ? 50 : 20;

        const price = Math.round(baseHash * (20 + Math.random() * 20));
        const randomName = `${namePrefixes[Math.floor(Math.random() * namePrefixes.length)]} ${nameTypes[Math.floor(Math.random() * nameTypes.length)]} #${Math.floor(Math.random() * 999)}`;

        await prisma.worm.create({
          data: {
            name: randomName,
            rarity: randRarity as any,
            role: randRole,
            hashRate: baseHash,
            price,
            isForSale: true,
            atk: Math.round(baseAtk),
            def: Math.round(baseDef),
            speed: Math.round(baseSpeed),
            hp: 100,
            maxHp: 100
          }
        });
      }
    }
  } catch (e) {
    console.error("[MarketSpawn Error]", e);
  }
}

export async function executeTickIfNeeded() {
  await spawnMarketWormsIfNeeded();
  await ensureForeignEconomiesAndContracts();
  await ensureGovernmentAndElections();

  if (isTicking) return;

  try {
    isTicking = true;

    const lastHistory = await prisma.rateHistory.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const elapsedSeconds = lastHistory ? (now.getTime() - new Date(lastHistory.createdAt).getTime()) / 1000 : 999;

    if (elapsedSeconds < 60) {
      return;
    }

    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });

    const activeWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
    const totalSupplyRate = activeWorms.reduce((acc, w) => acc + w.hashRate, 0);

    const allUsers = await prisma.user.findMany({ select: { balance: true } });
    const totalUserDirt = allUsers.reduce((s, u) => s + u.balance, 0);
    const m2MoneySupply = totalUserDirt + (cb?.bailoutFund || 0);

    let currentUsd = state ? state.usdRate : 40.0;
    let currentEur = state ? state.eurRate : 42.5;
    let prevUsdRate = currentUsd;
    let currencyName = state ? state.currencyName : "Dirt";
    let currencyVersion = state ? state.currencyVersion : 1;

    // ── РЕАЛЬНА МАКРОЕКОНОМІЧНА ФОРМУЛА ПЛАВАЮЧОГО КУРСУ (PPP + M2) ──────
    const baseGdp = Math.max(100000, totalSupplyRate * 120 + 50000);
    const m2Ratio = m2MoneySupply / baseGdp;
    // Використовуємо логарифм для згладжування масштабної гіперінфляції
    const moneySupplyImpact = Math.log10(Math.max(1.0, m2Ratio)) * 2.5;

    const keyRateDiff = ((cb?.keyRate || 5.0) - 5.0) * 0.4;

    const marketNoiseUsd = (Math.random() * 2.0) - 1.0;
    const marketNoiseEur = (Math.random() * 2.0) - 0.95;

    const rawUsdDelta = marketNoiseUsd + moneySupplyImpact - keyRateDiff;
    const rawEurDelta = marketNoiseEur + moneySupplyImpact * 1.05 - keyRateDiff * 0.9;

    // Обмежуємо максимальний стрибок за 1 тік, щоб курс не стрибав миттєво в стелю
    const maxJumpUsd = Math.max(3.0, currentUsd * 0.05);
    const maxJumpEur = Math.max(3.0, currentEur * 0.05);

    const clampedUsdDelta = Math.min(maxJumpUsd, Math.max(-maxJumpUsd, rawUsdDelta));
    const clampedEurDelta = Math.min(maxJumpEur, Math.max(-maxJumpEur, rawEurDelta));

    // Прибираємо жорсткий ліміт в 85/90, дозволяючи реальну інфляцію, але з обмеженням знизу
    currentUsd = Math.round(Math.max(10.0, currentUsd + clampedUsdDelta) * 100) / 100;
    currentEur = Math.round(Math.max(11.0, currentEur + clampedEurDelta) * 100) / 100;

    const rawInflation = prevUsdRate > 0 ? ((currentUsd - prevUsdRate) / prevUsdRate) * 100 : 0;
    const smoothedInflation = state ? state.inflationRate * 0.7 + rawInflation * 0.3 : 0;

    await prisma.systemState.upsert({
      where: { id: "singleton" },
      update: {
        usdRate: currentUsd,
        eurRate: currentEur,
        prevUsdRate: prevUsdRate,
        inflationRate: Math.round(smoothedInflation * 100) / 100,
        moneySupply: m2MoneySupply,
        currencyName,
        currencyVersion
      },
      create: {
        id: "singleton",
        usdRate: currentUsd,
        eurRate: currentEur,
        prevUsdRate: prevUsdRate,
        inflationRate: Math.round(smoothedInflation * 100) / 100,
        moneySupply: m2MoneySupply,
        currencyName,
        currencyVersion
      }
    });

    await prisma.foreignEconomy.update({ where: { id: "US" }, data: { exchangeRate: currentUsd } });
    await prisma.foreignEconomy.update({ where: { id: "EU" }, data: { exchangeRate: currentEur } });

    await prisma.rateHistory.create({
      data: {
        usdRate: currentUsd,
        eurRate: currentEur,
        inflation: Math.round(smoothedInflation * 100) / 100
      }
    });

    // ── МОНЕТАРНА ПОЛІТИКА ТА ОРЕКДА БАНКІВ ЦЕНТРАЛЬНОГО БАНКУ ───────────
    if (cb) {
      let newKeyRate = cb.keyRate;
      let qeActive = cb.qeActive;
      let bailoutDelta = 0;

      const TARGET_KEY_RATE = 5.0;

      if (smoothedInflation > 3.0) {
        const hike = Math.min(1.0, (smoothedInflation - 3.0) * 0.25);
        newKeyRate = Math.min(20.0, newKeyRate + hike);
        qeActive = false;
      } else if (smoothedInflation < 1.5) {
        const cut = Math.min(0.8, Math.max(0.2, (newKeyRate - TARGET_KEY_RATE) * 0.1));
        newKeyRate = Math.max(TARGET_KEY_RATE, newKeyRate - cut);
        qeActive = smoothedInflation < -0.5;
      } else {
        if (newKeyRate > TARGET_KEY_RATE) newKeyRate = Math.max(TARGET_KEY_RATE, newKeyRate - 0.2);
        else if (newKeyRate < TARGET_KEY_RATE) newKeyRate = Math.min(TARGET_KEY_RATE, newKeyRate + 0.2);
        qeActive = false;
      }

      // Податок на розкіш (> 50,000 Dirt)
      const richUsers = await prisma.user.findMany({ where: { balance: { gt: 50000 } } });
      for (const ru of richUsers) {
        const tax = Math.round(ru.balance * 0.015 * 100) / 100;
        if (tax > 0) {
          await prisma.user.update({ where: { id: ru.id }, data: { balance: { decrement: tax } } });
          bailoutDelta += tax;
        }
      }

      // 🏦 1. ОРЕНДА ТА ОПЕРАЦІЙНІ ВИТРАТИ БАНКІВ (Bank Operating Maintenance):
      // Усі активні банки (ігрові та створені гравцями) сплачують 100 Dirt/день (хвилину) за утримання.
      // Кошти беруться ВИКЛЮЧНО з резервів банку (reserve).
      const activeBanks = await prisma.bank.findMany({ where: { isBankrupt: false, isClosedByCB: false } });
      const bankRentFee = 100;

      for (const bank of activeBanks) {
        // Динамічна адаптивна ставка банку до інфляції (реальна ставка = KeyRate + Inflation * 0.5)
        const adjustedInterest = Math.round(Math.max(6.0, newKeyRate + Math.max(0, smoothedInflation * 0.5)) * 10) / 10;

        if (bank.reserve >= bankRentFee) {
          await prisma.bank.update({
            where: { id: bank.id },
            data: { reserve: { decrement: bankRentFee }, interestRate: adjustedInterest }
          });
          bailoutDelta += bankRentFee;
        } else if (cb.bailoutFund >= 5000) {
          // Рефінансування ЦБ при нестачі оренди у резервах
          await prisma.bank.update({
            where: { id: bank.id },
            data: { reserve: { increment: 5000 - bankRentFee }, interestRate: adjustedInterest }
          });
          bailoutDelta -= (5000 - bankRentFee);
        } else {
          // Банкрутство через виснаження резервів банку
          await prisma.bank.update({
            where: { id: bank.id },
            data: { isBankrupt: true }
          });
        }
      }

      // Прострочені кредити
      const expiredLoans = await prisma.loan.findMany({
        where: { dueDate: { lt: new Date() } },
        include: { user: { include: { worms: { orderBy: { level: 'asc' }, take: 1 } } } }
      });

      for (const loan of expiredLoans) {
        if (loan.user.worms.length > 0) {
          const wormToSeize = loan.user.worms[0];
          await prisma.worm.update({
            where: { id: wormToSeize.id },
            data: { ownerId: null, isForSale: true, price: Math.round(loan.amount * 1.2) }
          });
        }
        await prisma.loan.delete({ where: { id: loan.id } });
      }

      const newBailoutFund = Math.max(0, cb.bailoutFund + bailoutDelta);
      const newGdp = Math.round(totalSupplyRate * 120 + totalUserDirt * 0.4 + newBailoutFund);

      await prisma.centralBank.update({
        where: { id: "singleton" },
        data: {
          keyRate: Math.round(newKeyRate * 100) / 100,
          bailoutFund: newBailoutFund,
          gdp: newGdp,
          qeActive
        }
      });
    }

    // ── 🏛️ PATCH 7: ОБРОБКА ДЕКРЕТІВ, РЕЙТИНГУ, ПАРЛАМЕНТУ ТА ПЕТИЦІЙ ──
    try {
      await applyDecreeEffects();
      await processParliamentSeats();
      await processParliamentBills();
      await processPetitions();
      // Рейтинг оновлюється всередині ensureGovernmentAndElections (кожні 5 тіків)
    } catch (e) {
      console.error("[Patch7 Governance Error]", e);
    }

    // ── 🏛️ Patch 7: Завантажуємо активні декрети для застосування ефектів на черв'яків ──
    const activeDecrees = await (prisma as any).presidentialDecree.findMany({
      where: { isActive: true, isVetoed: false, expiresAt: { gt: new Date() } }
    }).catch(() => []);
    const hasMiningBoost = activeDecrees.some((d: any) => d.effectType === 'MINING_BOOST');
    const hasFoodSubsidy = activeDecrees.some((d: any) => d.effectType === 'FOOD_SUBSIDY');
    const hasGarrisonBuff = activeDecrees.some((d: any) => d.effectType === 'GARRISON_BUFF');

    // ── 🌾 100% ОРГАНІЧНЕ ВИРОБНИЦТВО 4 РЕСУРСІВ ТА ЦІНОВА ЕЛАСТИЧНІСТЬ ──
    const facilities = await (prisma as any).stateFacility.findMany({
      include: { assignedWorms: true }
    });

    let addFood = 0;
    let addGems = 0;
    let addTools = 0;
    let addMeds = 0;

    for (const fac of facilities) {
      const activeWormsCount = fac.assignedWorms.length;
      if (activeWormsCount === 0) continue; // 0 робітників = 0 продуктивності!

      const facHashSum = fac.assignedWorms.reduce((acc: number, w: any) => acc + w.hashRate, 0);
      if (fac.type === "FARM") addFood += Math.min(fac.outputRate, Math.max(1, Math.round((facHashSum / 500) * 10) / 10));
      else if (fac.type === "MINE") addGems += Math.min(fac.outputRate, Math.max(1, Math.round((facHashSum / 800) * 10) / 10));
      else if (fac.type === "WORKSHOP") addTools += Math.min(fac.outputRate, Math.max(1, Math.round((facHashSum / 1000) * 10) / 10));
      else if (fac.type === "MEDICAL_CENTER") addMeds += Math.min(fac.outputRate, Math.max(1, Math.round((facHashSum / 1200) * 10) / 10));
    }

    const stateRes = await (prisma as any).stateResource.findUnique({ where: { id: "singleton" } });
    
    let estimatedFoodConsumption = 0;
    let estimatedMedConsumption = 0;
    let estimatedToolConsumption = 0;
    let estimatedGemConsumption = 0;
    
    let curFoodPrice = 10;
    let curMedPrice = 15;
    
    let MAX_STOCK = 100000;
    
    if (stateRes) {
      const totalWormsCount = await prisma.worm.count();
      const toolUserWormsCount = await prisma.worm.count({ where: { facilityId: { not: null }, equipmentId: { not: null } } });
      const activeWorkshopCount = facilities.filter((f: any) => f.type === "WORKSHOP" && f.assignedWorms.length > 0).length;

      // Нормалізуємо споживання (оцінка для формування цін)
      // Черв'як втрачає 15 голоду за тік. 1 їжа відновлює 50. Отже ~0.3 їжі на черв'яка за тік
      estimatedFoodConsumption = Math.round(totalWormsCount * 0.3); 
      estimatedGemConsumption = activeWorkshopCount * 10;
      estimatedToolConsumption = toolUserWormsCount;
      // Оцінка ліків: ~10% черв'яків потребують лікування
      estimatedMedConsumption = Math.round(totalWormsCount * 0.1); 

      const warehousesCount = facilities.filter((f: any) => f.type === "WAREHOUSE").length;
      MAX_STOCK = 100000 + (warehousesCount * 250000);
      
      const virtualFoodStock = Math.min(MAX_STOCK, Math.max(0, stateRes.foodStock + addFood - estimatedFoodConsumption));
      const virtualGemStock = Math.min(MAX_STOCK, Math.max(0, stateRes.gemStock + addGems - estimatedGemConsumption));
      const virtualToolStock = Math.min(MAX_STOCK, Math.max(0, stateRes.toolStock + addTools - estimatedToolConsumption));
      const virtualMedStock = Math.min(MAX_STOCK, Math.max(0, stateRes.medStock + addMeds - estimatedMedConsumption));

      // ── ГНУЧКА ЕЛАСТИЧНА ФОРМУЛА ЦІНОУТВОРЕННЯ ──
      const inflationMult = 1 + Math.max(0, smoothedInflation / 100);
      
      const wormStats = await prisma.worm.aggregate({ _avg: { dirtWallet: true } });
      const avgWallet = wormStats._avg.dirtWallet || 50.0;
      const purchasingPowerMult = Math.pow(Math.max(10, avgWallet) / 50.0, 0.6);
      
      // Цільові запаси масштабуються залежно від популяції
      const TARGET_FOOD = Math.max(500, totalWormsCount * 100);
      const TARGET_GEMS = Math.max(300, totalWormsCount * 50);
      const TARGET_TOOLS = Math.max(200, totalWormsCount * 30);
      const TARGET_MEDS = Math.max(200, totalWormsCount * 30);

      const foodScarcity = Math.pow(TARGET_FOOD / Math.max(10, virtualFoodStock), 0.65);
      const foodFlowRatio = Math.pow(1 + Math.max(0, estimatedFoodConsumption - addFood) / Math.max(1, addFood + 5), 0.5);
      curFoodPrice = Math.max(5, Math.round(10 * foodScarcity * foodFlowRatio * inflationMult * purchasingPowerMult * 10) / 10);

      const gemScarcity = Math.pow(TARGET_GEMS / Math.max(10, virtualGemStock), 0.65);
      const gemFlowRatio = Math.pow(1 + Math.max(0, estimatedGemConsumption - addGems) / Math.max(1, addGems + 5), 0.5);
      const newGemPrice = Math.max(10, Math.round(25 * gemScarcity * gemFlowRatio * inflationMult * purchasingPowerMult * 10) / 10);

      const toolScarcity = Math.pow(TARGET_TOOLS / Math.max(10, virtualToolStock), 0.65);
      const toolFlowRatio = Math.pow(1 + Math.max(0, estimatedToolConsumption - addTools) / Math.max(1, addTools + 5), 0.5);
      const newToolPrice = Math.max(12, Math.round(30 * toolScarcity * toolFlowRatio * inflationMult * purchasingPowerMult * 10) / 10);

      const medScarcity = Math.pow(TARGET_MEDS / Math.max(10, virtualMedStock), 0.65);
      const medFlowRatio = Math.pow(1 + Math.max(0, estimatedMedConsumption - addMeds) / Math.max(1, addMeds + 5), 0.5);
      curMedPrice = Math.max(8, Math.round(15 * medScarcity * medFlowRatio * inflationMult * purchasingPowerMult * 10) / 10);

      // Оновлюємо ціни глобально ОДРАЗУ, щоб черв'яки бачили нові ціни
      await (prisma as any).stateResource.update({
        where: { id: "singleton" },
        data: {
          foodPrice: curFoodPrice,
          gemPrice: newGemPrice,
          toolPrice: newToolPrice,
          medPrice: curMedPrice
        }
      });
    }

    let actualFoodConsumed = 0;
    let actualMedsConsumed = 0;
    let actualToolsConsumed = estimatedToolConsumption;
    let actualGemsConsumed = estimatedGemConsumption;
    let treasuryDelta = 0;

    // ── РЕГЕНЕРАЦІЯ ХП ТА НАРАХУВАННЯ DIRT ГРАВЦЯМ ЗА ПРАЦЕВЛАШТОВАНИХ ЧЕРВ'ЯКІВ ──
    // ── 🏢 УТРИМАННЯ ДЕРЖАВНИХ СПОРУД (50 Dirt/хв для звичайних, 500 Dirt/хв для Складів) ──
    let totalFacilityRent = 0;
    for (const f of facilities) {
      if (f.type === "WAREHOUSE") {
        totalFacilityRent += 500;
      } else {
        totalFacilityRent += 50;
      }
    }
    const currBudget = await prisma.stateBudget.findUnique({ where: { id: "singleton" } });
    if (totalFacilityRent > 0 && currBudget) {
      const currentTreasury = currBudget.treasury;
      const rentDeduction = Math.min(currentTreasury, totalFacilityRent);
      if (rentDeduction > 0) {
        await (prisma as any).stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: rentDeduction } }
        }).catch(() => {});
      }
    }

    const activeUsers = await prisma.user.findMany({
      include: { worms: { include: { equipment: true } }, coalition: true }
    });

    const avgRate = (currentUsd + currentEur) / 2;
    const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;
    const stateBudget = await prisma.stateBudget.findUnique({ where: { id: "singleton" } });

    for (const u of activeUsers) {
      if (u.bannedUntil && new Date(u.bannedUntil) > new Date()) continue;
      let userHashrate = 0;

      let coalitionBonusPct = 0;
      if (u.coalitionId) {
        const coalitionSectors = await prisma.sector.findMany({
          where: { coalitionId: u.coalitionId },
          select: { miningBonusPct: true }
        });
        coalitionBonusPct = coalitionSectors.reduce((sum, sec) => sum + (sec.miningBonusPct || 0), 0);
      }
      const coalitionMultiplier = 1 + (coalitionBonusPct / 100);

      for (const worm of u.worms) {
        const updatedHp = Math.min(worm.maxHp || 100, (worm.hp || 100) + 5);
        const isOperational = updatedHp >= 30;
        const equipBonus = (worm.equipment && isOperational) ? worm.equipment.bonusRate : 0;
        const isEmployed = worm.facilityId !== null;

        let playerProfitFromWorm = 0;
        let wormWage = 0;

        if (isOperational && isEmployed) {
          const wormWagePercent = (worm as any).wagePercent ?? 20.0;
          const grossWormProfit = worm.hashRate * (1 + equipBonus / 100) * amortizationFactor * coalitionMultiplier;
          wormWage = Math.round((grossWormProfit * (wormWagePercent / 100)) * 100) / 100;

          const taxRate = (stateBudget?.dirtMiningTax || 2.0) / 100;
          const miningBoostMultiplier = hasMiningBoost ? 1.15 : 1.0; // Patch 7: +15% від декрету MINING_BOOST
          const boostedProfit = grossWormProfit * miningBoostMultiplier;
          const taxOnWorm = Math.round(((boostedProfit - wormWage) * taxRate) * 100) / 100;
          playerProfitFromWorm = Math.max(0, Math.round((boostedProfit - wormWage - taxOnWorm) * 100) / 100);

          if (taxOnWorm > 0) {
            await (prisma as any).stateBudget.update({
              where: { id: "singleton" },
              data: { treasury: { increment: taxOnWorm } }
            }).catch(() => {});
          }
        }

        if (isOperational && isEmployed) {
          userHashrate += playerProfitFromWorm;
        }

        const newXp = worm.xp + (isEmployed ? 5 : 1);
        let newLevel = worm.level;
        let newHashRate = worm.hashRate;
        if (newXp >= newLevel * 100) {
          newLevel += 1;
          newHashRate = Math.round((worm.hashRate + 2) * 10) / 10;
        }

        // Вимоги за рідкістю
        const expectedWage = worm.rarity === "COMMON" ? 3.0 : worm.rarity === "RARE" ? 6.0 : worm.rarity === "EPIC" ? 12.0 : worm.rarity === "LEGENDARY" ? 25.0 : 50.0;
        
        let newSatisfaction = (worm as any).satisfaction ?? 80.0;
        if (wormWage >= expectedWage) {
          newSatisfaction = Math.min(100.0, newSatisfaction + 2.0);
        } else {
          newSatisfaction = Math.max(10.0, newSatisfaction - 3.0);
        }

        let newHunger = Math.max(0, ((worm as any).hunger ?? 100.0) - 15.0);
        let wormDirtWallet = ((worm as any).dirtWallet ?? 50.0) + wormWage;

        // Автономна купівля харчування черв'яком (з декретом FOOD_SUBSIDY держава покриває 50%)
        const foodPriceForWorm = hasFoodSubsidy ? Math.round(curFoodPrice * 0.5 * 100) / 100 : curFoodPrice;
        const foodSubsidyAmount = hasFoodSubsidy ? curFoodPrice - foodPriceForWorm : 0;
        const availableFood = (stateRes?.foodStock || 0) + addFood - actualFoodConsumed;
        if (newHunger < 70) {
          if (wormDirtWallet >= foodPriceForWorm && availableFood >= 1) {
            wormDirtWallet -= foodPriceForWorm;
            newHunger = Math.min(100, newHunger + 50);
            actualFoodConsumed += 1;
            treasuryDelta += (foodPriceForWorm - foodSubsidyAmount);
          } else if (wormDirtWallet < foodPriceForWorm) {
            // Черв'як не має грошей на їжу! Невдоволення падає через бідність
            newSatisfaction = Math.max(0.0, newSatisfaction - 5.0);
          }
        }

        // Автономне лікування
        let finalHp = updatedHp;
        const availableMeds = (stateRes?.medStock || 0) + addMeds - actualMedsConsumed;
        if (updatedHp < 60 && wormDirtWallet >= curMedPrice && availableMeds >= 1) {
          wormDirtWallet -= curMedPrice;
          finalHp = Math.min(worm.maxHp || 100, updatedHp + 50);
          actualMedsConsumed += 1;
          treasuryDelta += curMedPrice;
        }

        // Погашення кредиту черв'яком у банк
        const activeWormLoan = await (prisma as any).wormLoan.findFirst({ where: { wormId: worm.id } });
        if (activeWormLoan && wormDirtWallet >= 30) {
          const repayAmt = Math.round(activeWormLoan.amount * 1.1);
          wormDirtWallet -= repayAmt;
          if (activeWormLoan.bankId) {
            await prisma.bank.update({
              where: { id: activeWormLoan.bankId },
              data: { reserve: { increment: repayAmt } }
            }).catch(() => {});
          }
          await (prisma as any).wormLoan.delete({ where: { id: activeWormLoan.id } }).catch(() => {});
        }

        // Автономний мікрокредит черв'яка у банку (Розумний вибір за вигідністю та резервом)
        if (wormDirtWallet < 5 && newHunger < 40 && !activeWormLoan) {
          const eligibleBanks = await prisma.bank.findMany({
            where: { isBankrupt: false, isClosedByCB: false, reserve: { gte: 25 } }
          });

          if (eligibleBanks.length > 0) {
            // Розумне сортування: черв'як обирає банк з найнижчою відсотковою ставкою та найбільшим резервом!
            eligibleBanks.sort((a: any, b: any) => {
              if (a.interestRate !== b.interestRate) return a.interestRate - b.interestRate;
              return b.reserve - a.reserve;
            });
            const activeBank = eligibleBanks[0];

            wormDirtWallet += 25;
            await prisma.bank.update({
              where: { id: activeBank.id },
              data: { reserve: { decrement: 25 } }
            }).catch(() => {});
            await (prisma as any).wormLoan.create({
              data: {
                wormId: worm.id,
                bankId: activeBank.id,
                amount: 25,
                dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000)
              }
            }).catch(() => {});
          }
        }

        await (prisma as any).worm.update({
          where: { id: worm.id },
          data: {
            hp: finalHp,
            xp: newXp,
            level: newLevel,
            hashRate: newHashRate,
            dirtWallet: wormDirtWallet,
            hunger: newHunger,
            satisfaction: newSatisfaction
          }
        });
      }

      const coalitionBonus = u.coalition ? 1.05 : 1.0;
      const netProfit = Math.round(userHashrate * coalitionBonus * 100) / 100;

      if (netProfit > 0) {
        await prisma.user.update({
          where: { id: u.id },
          data: { balance: { increment: netProfit } }
        });
      }
    }
    
    // Оновлюємо глобальні запаси і бюджет ОДНИМ запитом після обробки всіх черв'яків
    if (stateRes) {
      const finalFoodStock = Math.min(MAX_STOCK, Math.max(0, stateRes.foodStock + addFood - actualFoodConsumed));
      const finalGemStock = Math.min(MAX_STOCK, Math.max(0, stateRes.gemStock + addGems - actualGemsConsumed));
      const finalToolStock = Math.min(MAX_STOCK, Math.max(0, stateRes.toolStock + addTools - actualToolsConsumed));
      const finalMedStock = Math.min(MAX_STOCK, Math.max(0, stateRes.medStock + addMeds - actualMedsConsumed));

      await (prisma as any).stateResource.update({
        where: { id: "singleton" },
        data: {
          foodStock: finalFoodStock,
          gemStock: finalGemStock,
          toolStock: finalToolStock,
          medStock: finalMedStock
        }
      });

      await (prisma as any).resourceHistory.create({
        data: {
          foodStock: finalFoodStock,
          foodProduction: addFood,
          foodConsumption: actualFoodConsumed,
          gemStock: finalGemStock,
          gemProduction: addGems,
          gemConsumption: actualGemsConsumed,
          toolStock: finalToolStock,
          toolProduction: addTools,
          toolConsumption: actualToolsConsumed,
          medStock: finalMedStock,
          medProduction: addMeds,
          medConsumption: actualMedsConsumed
        }
      }).catch(() => {});
    }

    if (treasuryDelta !== 0) {
      await (prisma as any).stateBudget.update({
        where: { id: "singleton" },
        data: { treasury: { increment: treasuryDelta } }
      }).catch(() => {});
    }

  } catch (e) {
    console.error("[TickEngine Error]", e);
  } finally {
    isTicking = false;
  }
}
