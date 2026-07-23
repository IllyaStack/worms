import { prisma } from "@/lib/prisma";

import { ensureGovernmentAndElections } from "@/lib/presidentEngine";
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
    if (marketWormsCount < 60) {
      const rarities = ["COMMON", "RARE", "EPIC", "LEGENDARY"];
      const roles = ["MINER", "ATTACKER", "DEFENDER", "SCOUT"];
      const namePrefixes = ["🪱 Гірський", "⚡ Кварцовий", "🛡️ Броньований", "🔥 Лавовий", "💎 Алмазний", "🌪️ Швидкісний", "⚔️ Бойовий", "🔮 Ефірний", "🦾 Кібер-"];
      const nameTypes = ["Бурильник", "Магнат", "Жнець", "Титан", "Кріт", "Страж", "Штурмовик", "Стратег", "Сапер"];

      // Створюємо РІВНО 3 НОВИХ ЧЕРВ'ЯКИ за раз!
      for (let i = 0; i < 3; i++) {
        const randRarity = rarities[Math.floor(Math.random() * rarities.length)];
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
    const moneySupplyImpact = (m2Ratio - 1.0) * 1.5;

    const keyRateDiff = ((cb?.keyRate || 5.0) - 5.0) * 0.4;

    const marketNoiseUsd = (Math.random() * 2.0) - 1.0;
    const marketNoiseEur = (Math.random() * 2.0) - 0.95;

    const usdDelta = marketNoiseUsd + moneySupplyImpact - keyRateDiff;
    const eurDelta = marketNoiseEur + moneySupplyImpact * 1.05 - keyRateDiff * 0.9;

    currentUsd = Math.round(Math.min(85.0, Math.max(25.0, currentUsd + usdDelta)) * 100) / 100;
    currentEur = Math.round(Math.min(90.0, Math.max(26.0, currentEur + eurDelta)) * 100) / 100;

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

      // 🏦 1. ОРЕКДА ТА ОПЕРАЦІЙНІ ВИТРАТИ БАНКІВ (Bank Operating Rent):
      // Кожен активний банк сплачує 20 Dirt/хв за утримання серверів та ліцензію.
      // Якщо в банку < 20 Dirt і ЦБ не може його рефінансувати — банк стає банкрутом через несплату оренди.
      const activeBanks = await prisma.bank.findMany({ where: { isBankrupt: false, isClosedByCB: false } });
      const bankRentFee = 20;

      for (const bank of activeBanks) {
        // Динамічна адаптива ставка банку до інфляції (реальна ставка = KeyRate + Inflation * 0.5)
        const adjustedInterest = Math.round(Math.max(6.0, newKeyRate + Math.max(0, smoothedInflation * 0.5)) * 10) / 10;

        if (bank.reserve >= bankRentFee) {
          await prisma.bank.update({
            where: { id: bank.id },
            data: { reserve: { decrement: bankRentFee }, interestRate: adjustedInterest }
          });
          bailoutDelta += bankRentFee;
        } else if (cb.bailoutFund >= 5000) {
          // Рефінансування ЦБ при нестачі оренди
          await prisma.bank.update({
            where: { id: bank.id },
            data: { reserve: { increment: 5000 }, interestRate: adjustedInterest }
          });
          bailoutDelta -= 5000;
        } else {
          // Банкрутство через неуплату оренди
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

    // ── РЕГЕНЕРАЦІЯ ХП ТА НАРАХУВАННЯ DIRT ГРАВЦЯМ ─────────────────────
    const activeUsers = await prisma.user.findMany({
      include: { worms: { include: { equipment: true } }, coalition: true }
    });

    const avgRate = (currentUsd + currentEur) / 2;
    const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;

    for (const u of activeUsers) {
      if (u.bannedUntil && new Date(u.bannedUntil) > new Date()) continue;
      let userHashrate = 0;
      for (const worm of u.worms) {
        const updatedHp = Math.min(worm.maxHp || 100, (worm.hp || 100) + 5);
        const isOperational = updatedHp >= 30;
        const equipBonus = (worm.equipment && isOperational) ? worm.equipment.bonusRate : 0;

        // 🌾 АВТОНОМНИЙ РОЗРАХУНОК ЗАРПЛАТИ ТА СПОЖИВАННЯ ЧЕРВ'ЯКА
        const wormWagePercent = (worm as any).wagePercent ?? 20.0;
        const grossWormProfit = (worm.hashRate + equipBonus) * amortizationFactor;
        const wormWage = Math.round((grossWormProfit * (wormWagePercent / 100)) * 100) / 100;
        const playerProfitFromWorm = Math.max(0, Math.round((grossWormProfit - wormWage) * 100) / 100);

        if (isOperational) {
          userHashrate += playerProfitFromWorm;
        }

        const newXp = worm.xp + 5;
        let newLevel = worm.level;
        let newHashRate = worm.hashRate;
        if (newXp >= newLevel * 100) {
          newLevel += 1;
          newHashRate = Math.round((worm.hashRate * 1.1) * 10) / 10;
        }

        // Вимоги за рідкістю
        const expectedWage = worm.rarity === "COMMON" ? 3.0 : worm.rarity === "RARE" ? 6.0 : worm.rarity === "EPIC" ? 12.0 : worm.rarity === "LEGENDARY" ? 25.0 : 50.0;
        
        let newSatisfaction = (worm as any).satisfaction ?? 80.0;
        if (wormWage >= expectedWage) {
          newSatisfaction = Math.min(100.0, newSatisfaction + 2.0);
        } else {
          newSatisfaction = Math.max(10.0, newSatisfaction - 3.0);
        }

        let newHunger = Math.max(0, ((worm as any).hunger ?? 100.0) - 5.0);
        let wormDirtWallet = ((worm as any).dirtWallet ?? 50.0) + wormWage;

        // Автономна купівля харчування черв'яком
        if (newHunger < 70 && wormDirtWallet >= 10) {
          wormDirtWallet -= 10;
          newHunger = Math.min(100, newHunger + 35);
          await (prisma as any).stateBudget.update({ where: { id: "singleton" }, data: { treasury: { increment: 10 } } }).catch(() => {});
        }

        // Автономне лікування
        let finalHp = updatedHp;
        if (updatedHp < 60 && wormDirtWallet >= 15) {
          wormDirtWallet -= 15;
          finalHp = Math.min(worm.maxHp || 100, updatedHp + 35);
          await (prisma as any).stateBudget.update({ where: { id: "singleton" }, data: { treasury: { increment: 15 } } }).catch(() => {});
        }

        // Автономний мікрокредит черв'яка у банку
        if (wormDirtWallet < 5 && newHunger < 40) {
          wormDirtWallet += 25;
          const activeBank = await prisma.bank.findFirst({ where: { isBankrupt: false, isClosedByCB: false } });
          if (activeBank) {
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

      // Перевірка активного Президента та Указів
    const activeDecree = await prisma.presidentialDecree.findFirst({
      where: { expiresAt: { gt: new Date() }, isVetoed: false },
      orderBy: { createdAt: 'desc' }
    });

    let decreeMultiplier = 1.0;
    if (activeDecree) {
      if (activeDecree.effectType === "MINING_BOOST") decreeMultiplier = activeDecree.effectValue;
      else if (activeDecree.effectType === "ECO_TAX") decreeMultiplier = activeDecree.effectValue;
    }

    const stateBudget = await prisma.stateBudget.findUnique({ where: { id: "singleton" } });
    const miningTaxRate = (stateBudget?.dirtMiningTax || 2.0) / 100;
    const coalitionBonus = u.coalition ? 1.05 : 1.0;

    let miningFundBonus = 1.0;
    let subsidyFromFund = 0;
    if (stateBudget && stateBudget.miningFund >= 50) {
      miningFundBonus = 1.05; // +5% субсидія з Фонду Майнінгу
    }

    const grossProfit = Math.round(userHashrate * amortizationFactor * coalitionBonus * decreeMultiplier * miningFundBonus * 100) / 100;
    const taxAmount = Math.round(grossProfit * miningTaxRate * 100) / 100;
    const netProfit = Math.round((grossProfit - taxAmount) * 100) / 100;

    if (miningFundBonus > 1.0 && grossProfit > 0) {
      subsidyFromFund = Math.round(grossProfit * 0.05 * 100) / 100;
    }

      if (netProfit > 0) {
        await prisma.$transaction([
          prisma.user.update({
            where: { id: u.id },
            data: { balance: { increment: netProfit } }
          }),
          ...(taxAmount > 0 ? [
            prisma.stateBudget.update({
              where: { id: "singleton" },
              data: { treasury: { increment: taxAmount } }
            })
          ] : []),
          ...(subsidyFromFund > 0 ? [
            prisma.stateBudget.update({
              where: { id: "singleton" },
              data: { miningFund: { decrement: subsidyFromFund } }
            })
          ] : [])
        ]);
      }
    }

  } catch (e) {
    console.error("[TickEngine Error]", e);
  } finally {
    isTicking = false;
  }
}
