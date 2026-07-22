import { prisma } from "@/lib/prisma";

let isTicking = false;
let lastMarketSpawnTime = 0;

// Функція спавну нових черв'яків на ринку кожні 15 секунд
export async function spawnMarketWormsIfNeeded() {
  const now = Date.now();
  if (now - lastMarketSpawnTime < 15000) return;
  lastMarketSpawnTime = now;

  try {
    const marketWormsCount = await prisma.worm.count({ where: { isForSale: true, ownerId: null } });
    if (marketWormsCount < 15) {
      const rarities = ["COMMON", "RARE", "EPIC", "LEGENDARY"];
      const roles = ["MINER", "ATTACKER", "DEFENDER", "SCOUT"];

      const randRarity = rarities[Math.floor(Math.random() * rarities.length)];
      const randRole = roles[Math.floor(Math.random() * roles.length)];

      const baseHash = randRarity === "COMMON" ? 15 : randRarity === "RARE" ? 35 : randRarity === "EPIC" ? 75 : 150;
      const baseAtk = randRole === "ATTACKER" ? baseHash * 1.5 : baseHash * 0.5;
      const baseDef = randRole === "DEFENDER" ? baseHash * 1.8 : baseHash * 0.6;
      const baseSpeed = randRole === "SCOUT" ? 50 : 20;

      const price = Math.round(baseHash * (25 + Math.random() * 25));

      const namePrefixes = ["🪱 Гірський", "⚡ Кварцовий", "🛡️ Броньований", "🔥 Лавовий", "💎 Алмазний", "🌪️ Швидкісний", "⚔️ Бойовий"];
      const nameTypes = ["Бурильник", "Магнат", "Жнець", "Титан", "Кріт", "Страж", "Штурмовик"];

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
  } catch (e) {
    console.error("[MarketSpawn Error]", e);
  }
}

export async function executeTickIfNeeded() {
  // Спавн ринку черв'яків перевіряється при кожному виклику (кожні 15 секунд)
  await spawnMarketWormsIfNeeded();

  if (isTicking) return;

  try {
    isTicking = true;

    // Перевіряємо коли був останній тік у RateHistory
    const lastHistory = await prisma.rateHistory.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const elapsedSeconds = lastHistory ? (now.getTime() - new Date(lastHistory.createdAt).getTime()) / 1000 : 999;

    // Економічний тік відбувається кожні 60 секунд (1 хвилина)!
    if (elapsedSeconds < 60) {
      return;
    }

    // 1. Оновлення курсів USD / EUR
    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const activeWorms = await prisma.worm.findMany({ where: { ownerId: { not: null } } });
    const totalSupplyRate = activeWorms.reduce((acc, w) => acc + w.hashRate, 0);

    let currentUsd = state ? state.usdRate : 40.0;
    let currentEur = state ? state.eurRate : 42.5;
    let prevUsdRate = currentUsd;
    let currencyName = state ? state.currencyName : "Dirt";
    let currencyVersion = state ? state.currencyVersion : 1;

    const supplyImpact = (totalSupplyRate / 100) * 0.4;
    const usdShift = (Math.random() * 2.5) - 1.2;
    const eurShift = (Math.random() * 2.5) - 1.1;

    currentUsd = Math.round(Math.max(15.0, currentUsd + usdShift + supplyImpact) * 100) / 100;
    currentEur = Math.round(Math.max(16.0, currentEur + eurShift + supplyImpact * 1.05) * 100) / 100;

    // Деномінація якщо курс > 150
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

    const rawInflation = prevUsdRate > 0 ? ((currentUsd - prevUsdRate) / prevUsdRate) * 100 : 0;
    const smoothedInflation = state ? state.inflationRate * 0.7 + rawInflation * 0.3 : 0;

    await prisma.systemState.upsert({
      where: { id: "singleton" },
      update: {
        usdRate: currentUsd,
        eurRate: currentEur,
        prevUsdRate: prevUsdRate,
        inflationRate: Math.round(smoothedInflation * 100) / 100,
        currencyName,
        currencyVersion
      },
      create: {
        id: "singleton",
        usdRate: currentUsd,
        eurRate: currentEur,
        prevUsdRate: prevUsdRate,
        inflationRate: Math.round(smoothedInflation * 100) / 100,
        currencyName,
        currencyVersion
      }
    });

    // 2. Запис ТІКУ в RateHistory
    await prisma.rateHistory.create({
      data: {
        usdRate: currentUsd,
        eurRate: currentEur,
        inflation: Math.round(smoothedInflation * 100) / 100
      }
    });

    // 3. РЕГЕНЕРАЦІЯ ХП ЧЕРВ'ЯКІВ (+5 HP щохвилини) & НАРАХУВАННЯ DIRT
    const activeUsers = await prisma.user.findMany({
      include: { worms: { include: { equipment: true } }, coalition: true }
    });

    const avgRate = (currentUsd + currentEur) / 2;
    const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;

    for (const u of activeUsers) {
      if (u.bannedUntil && new Date(u.bannedUntil) > new Date()) continue;
      let userHashrate = 0;
      for (const worm of u.worms) {
        // Регенерація HP (+5 HP кожну хвилину)
        const updatedHp = Math.min(worm.maxHp || 100, (worm.hp || 100) + 5);

        // Черв'яки з HP < 30 поранені і не майнять до відновлення!
        const isOperational = updatedHp >= 30;
        const equipBonus = (worm.equipment && isOperational) ? worm.equipment.bonusRate : 0;

        if (isOperational) {
          userHashrate += worm.hashRate + equipBonus;
        }

        // XP та прокачка рівнів черв'яків
        const newXp = worm.xp + 5;
        let newLevel = worm.level;
        let newHashRate = worm.hashRate;
        if (newXp >= newLevel * 100) {
          newLevel += 1;
          newHashRate = Math.round((worm.hashRate * 1.1) * 10) / 10;
        }

        await prisma.worm.update({
          where: { id: worm.id },
          data: {
            hp: updatedHp,
            xp: newXp,
            level: newLevel,
            hashRate: newHashRate
          }
        });
      }

      const coalitionBonus = u.coalition ? 1.05 : 1.0;
      // Прибуток за 1 тік (60 секунд = 1 повна хвилина від робочого hashrate)
      const tickProfit = Math.round(userHashrate * amortizationFactor * coalitionBonus * 100) / 100;

      if (tickProfit > 0) {
        await prisma.user.update({
          where: { id: u.id },
          data: { balance: { increment: tickProfit } }
        });
      }
    }

    // 4. ГЕНЕРАЦІЯ НОВИН ДЛЯ ГАЗЕТ
    const allPapers = await prisma.newspaper.findMany({ where: { isClosed: false } });
    if (allPapers.length > 0 && Math.random() < 0.4) {
      const paper = allPapers[Math.floor(Math.random() * allPapers.length)];
      await prisma.article.create({
        data: {
          newspaperId: paper.id,
          title: `📈 Динаміка Ринку: Курс USD=${currentUsd} Dirt | Хешрейт ${totalSupplyRate} TH/s`,
          content: `Фінансові аналітики відзначають високу активність підземних майнерів. Курс EUR закріпився на позначці ${currentEur} Dirt.`,
          category: "FINANCE",
          isFake: false
        }
      });
    }

  } catch (e) {
    console.error("[TickEngine Error]", e);
  } finally {
    isTicking = false;
  }
}
