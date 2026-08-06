import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Rarity } from "@/generated/prisma/client";

export const dynamic = 'force-dynamic';

async function ensureMarketReplenished() {
  try {
    const systemWormsCount = await prisma.worm.count({
      where: { ownerId: null, isForSale: true }
    });

    if (systemWormsCount < 20) {
      const needed = 20 - systemWormsCount;
      const prefixes = ["Швидкий", "Ґрунтовий", "Підземний", "Супер-Ґрунтовий", "Механізований", "Титановий", "Квантовий", "Бойовий", "Магматичний"];
      const names = ["Черв'як", "Хробак", "Шахтар", "Рихлитель", "Землерий", "Штурмовик", "Гвардієць"];
      const roles = ["MINER", "ATTACKER", "DEFENDER", "SCOUT"];

      const newWorms = [];
      for (let i = 0; i < needed; i++) {
        const rand = Math.random();
        let rarity: Rarity = Rarity.COMMON;
        let hashRate = 15;
        let price = 450;

        if (rand > 0.98) {
          rarity = Rarity.ANICHKIN;
          hashRate = 500;
          price = 1000000000;
        } else if (rand > 0.94) {
          rarity = Rarity.CHARLIE_KIRKA;
          hashRate = 0;
          price = 12000;
        } else if (rand > 0.85) {
          rarity = Rarity.LEGENDARY;
          hashRate = Math.round((120 + Math.random() * 80) * 10) / 10;
          price = Math.round(hashRate * 50);
        } else if (rand > 0.65) {
          rarity = Rarity.EPIC;
          hashRate = Math.round((50 + Math.random() * 40) * 10) / 10;
          price = Math.round(hashRate * 35);
        } else if (rand > 0.35) {
          rarity = Rarity.RARE;
          hashRate = Math.round((25 + Math.random() * 20) * 10) / 10;
          price = Math.round(hashRate * 25);
        } else {
          rarity = Rarity.COMMON;
          hashRate = Math.round((10 + Math.random() * 10) * 10) / 10;
          price = Math.round(hashRate * 20);
        }

        const role = roles[Math.floor(Math.random() * roles.length)];
        const atk = Math.round(role === "ATTACKER" ? hashRate * 1.5 : hashRate * 0.6);
        const def = Math.round(role === "DEFENDER" ? hashRate * 1.8 : hashRate * 0.7);
        const speed = Math.round(role === "SCOUT" ? 60 : 25);

        const namePrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const nameBase = names[Math.floor(Math.random() * names.length)];
        const name = rarity === Rarity.ANICHKIN ? `Особливий Анічкін #${Math.floor(Math.random() * 999)}` : `${namePrefix} ${nameBase} #${Math.floor(Math.random() * 999)}`;

        newWorms.push({
          name,
          rarity,
          role,
          hashRate,
          price,
          atk,
          def,
          speed,
          hp: 100,
          maxHp: 100,
          isForSale: true,
          ownerId: null
        });
      }

      if (newWorms.length > 0) {
        await prisma.worm.createMany({ data: newWorms });
      }
    }
  } catch (e) {
    console.error("Помилка поповнення ринку черв'яків:", e);
  }
}

import { spawnMarketWormsIfNeeded } from "@/lib/tickEngine";

export async function GET() {
  try {
    await spawnMarketWormsIfNeeded();
    await ensureMarketReplenished();

    const systemWorms = await prisma.worm.findMany({
      where: { isForSale: true, ownerId: null },
      include: { equipment: true }
    });
    
    const stateRes = await prisma.stateResource.findUnique({ where: { id: "singleton" } });
    const foodPrice = stateRes?.foodPrice || 5.0;

    const decrees = await prisma.presidentialDecree.findMany({
      where: { isActive: true, isVetoed: false }
    });
    const hasFoodSubsidy = decrees.some(d => d.effectType === "FOOD_SUBSIDY");

    return NextResponse.json({ worms: systemWorms, foodPrice, hasFoodSubsidy });
  } catch (error) {
    return NextResponse.json({ message: "Error fetching market" }, { status: 500 });
  }
}
