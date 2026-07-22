import { prisma } from "@/lib/prisma";

let isTicking = false;

export async function executeTickIfNeeded() {
  if (isTicking) return;

  try {
    isTicking = true;

    // Перевіряємо коли був останній тік у RateHistory
    const lastHistory = await prisma.rateHistory.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const elapsedSeconds = lastHistory ? (now.getTime() - new Date(lastHistory.createdAt).getTime()) / 1000 : 999;

    // Тік відбувається кожні 60 секунд (1 хвилина)!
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

    // 3. НАРАХУВАННЯ DIRT (ЗЕМЛІ) ВСІМ ГРАВЦЯМ
    const activeUsers = await prisma.user.findMany({
      include: { worms: { include: { equipment: true } }, coalition: true }
    });

    const avgRate = (currentUsd + currentEur) / 2;
    const amortizationFactor = 0.8 + (avgRate / 40.0) * 0.4;

    for (const u of activeUsers) {
      if (u.bannedUntil && new Date(u.bannedUntil) > new Date()) continue;
      let userHashrate = 0;
      for (const worm of u.worms) {
        const equipBonus = worm.equipment ? worm.equipment.bonusRate : 0;
        userHashrate += worm.hashRate + equipBonus;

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
          data: { xp: newXp, level: newLevel, hashRate: newHashRate }
        });
      }

      const coalitionBonus = u.coalition ? 1.05 : 1.0;
      // Прибуток за 1 тік (60 секунд = 1 повна хвилина від загального hashrate)
      const tickProfit = Math.round(userHashrate * amortizationFactor * coalitionBonus * 100) / 100;

      if (tickProfit > 0) {
        await prisma.user.update({
          where: { id: u.id },
          data: { balance: { increment: tickProfit } }
        });
      }
    }

    // 4. СПАВН НОВИХ ЧЕРВ'ЯКІВ НА РИНКУ
    const marketWormsCount = await prisma.worm.count({ where: { isForSale: true, ownerId: null } });
    if (marketWormsCount < 10) {
      const rarities = ["COMMON", "RARE", "EPIC", "LEGENDARY"];
      const randRarity = rarities[Math.floor(Math.random() * rarities.length)];
      const baseHash = randRarity === "COMMON" ? 15 : randRarity === "RARE" ? 35 : randRarity === "EPIC" ? 75 : 150;
      const price = Math.round(baseHash * (30 + Math.random() * 20));

      const names = ["🪱 Гірський Бурильник", "⚡ Кварцовий Магнат", "🛡️ Залізний Жнец", "🔥 Лавовий Титан", "💎 Алмазний Кріт"];
      const randomName = names[Math.floor(Math.random() * names.length)] + " #" + Math.floor(Math.random() * 999);

      await prisma.worm.create({
        data: {
          name: randomName,
          rarity: randRarity as any,
          hashRate: baseHash,
          price,
          isForSale: true,
          role: "MINER",
          atk: 10,
          def: 10,
          speed: 10
        }
      });
    }

    // 5. ГЕНЕРАЦІЯ НОВИН ДЛЯ ГАЗЕТ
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
