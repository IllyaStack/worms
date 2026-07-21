import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Rarity } from "@/generated/prisma/client";

export const dynamic = 'force-dynamic';

async function ensureMarketReplenished() {
  try {
    const systemWormsCount = await prisma.worm.count({
      where: { ownerId: null, isForSale: true }
    });

    if (systemWormsCount < 8) {
      const needed = 8 - systemWormsCount;
      const prefixes = ["Швидкий", "Грунтовий", "Підземний", "Супер-Грунтовий", "Механізований", "Титановий", "Квантовий"];
      const names = ["Черв'як", "Хробак", "Шахтар", "Рихлитель", "Землерий"];

      const newWorms = [];
      for (let i = 0; i < needed; i++) {
        const rand = Math.random();
        let rarity: Rarity = Rarity.COMMON;
        let hashRate = 1;
        let price = 150;

        if (rand > 0.97) {
          rarity = Rarity.ANICHKIN;
          hashRate = 0.1;
          price = 50000;
        } else if (rand > 0.92) {
          rarity = Rarity.CHARLIE_KIRKA;
          hashRate = 0; // Не працює, просто існує як колекційний предмет
          price = 12000;
        } else if (rand > 0.80) {
          rarity = Rarity.LEGENDARY;
          hashRate = Math.round((45 + Math.random() * 45) * 10) / 10;
          price = Math.round(hashRate * 120);
        } else if (rand > 0.70) {
          rarity = Rarity.EPIC;
          hashRate = Math.round((12 + Math.random() * 13) * 10) / 10;
          price = Math.round(hashRate * 90);
        } else if (rand > 0.40) {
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

        newWorms.push({
          name,
          rarity,
          hashRate,
          price,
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

export async function GET() {
  try {
    await ensureMarketReplenished();

    const marketWorms = await prisma.worm.findMany({
      where: { isForSale: true, ownerId: null },
      include: { equipment: true },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(marketWorms);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching market" }, { status: 500 });
  }
}
