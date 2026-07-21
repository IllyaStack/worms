import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { Rarity } from "@/generated/prisma/client";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { caseType } = await req.json(); // "BRONZE" (200 Dirt) or "GOLD" (1000 Dirt)

    const prices: Record<string, number> = {
      BRONZE: 200,
      GOLD: 1000
    };

    const price = prices[caseType];
    if (!price) return NextResponse.json({ message: "Невідомий кейс" }, { status: 400 });

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < price) {
        throw new Error("Недостатньо Dirt на балансі!");
      }

      // Списуємо вартість
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: price } }
      });

      // Визначаємо нагороду
      const rand = Math.random();
      let rarity: Rarity = Rarity.COMMON;
      let hashRate = 1;
      let name = "";

      if (caseType === "BRONZE") {
        if (rand > 0.8) {
          rarity = Rarity.RARE;
          hashRate = 5;
        } else {
          rarity = Rarity.COMMON;
          hashRate = 2;
        }
      } else if (caseType === "GOLD") {
        if (rand > 0.98) {
          rarity = Rarity.ANICHKIN;
          hashRate = 0.1;
        } else if (rand > 0.8) {
          rarity = Rarity.LEGENDARY;
          hashRate = 50;
        } else {
          rarity = Rarity.EPIC;
          hashRate = 15;
        }
      }

      hashRate = Math.round(hashRate * (0.9 + Math.random() * 0.3) * 10) / 10;
      const names = ["Кейсовий", "Скриньковий", "Скарбовий", "Таємничий"];
      name = rarity === Rarity.ANICHKIN ? `Анічкін #${Math.floor(Math.random() * 1000)}` : `${names[Math.floor(Math.random() * names.length)]} ${Math.floor(Math.random() * 1000)}`;

      const newWorm = await tx.worm.create({
        data: {
          name,
          rarity,
          hashRate,
          ownerId: userId,
          isForSale: false
        }
      });

      return newWorm;
    });

    return NextResponse.json({ message: "Кейс відкрито!", worm: result });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка при відкритті кейса" }, { status: 400 });
  }
}
