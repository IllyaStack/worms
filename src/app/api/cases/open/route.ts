import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

const CASE_PRICES: Record<string, number> = {
  TRASH: 50,
  BRONZE: 200,
  SILVER: 500,
  GOLD: 1000,
  DIAMOND: 5000,
  RADIOACTIVE: 15000,
  ALIEN: 50000,
  PRESIDENTIAL: 150000,
  DARK_MATTER: 500000,
  ANICHKIN_SINGULARITY: 2000000,
  QUANTUM: 10000000,
  TIME_MATRIX: 50000000,
  TITAN: 200000000,
  UNIVERSE: 1000000000,
  ABSOLUTE: 5000000000
};

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { caseType } = await req.json();
    const price = CASE_PRICES[caseType];

    if (!price) return NextResponse.json({ message: "Невідомий кейс" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.balance < price) {
      return NextResponse.json({ message: "Недостатньо Dirt" }, { status: 400 });
    }

    const rand = Math.random();
    let rarity: "COMMON" | "RARE" | "EPIC" | "LEGENDARY" | "BOSS" | "ANICHKIN" = "COMMON";
    let hashRate = 100;
    
    // 50% chance to lose everything on Anichkin Singularity
    if (caseType === "ANICHKIN_SINGULARITY") {
      if (rand < 0.5) {
        await prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: price } }
        });
        return NextResponse.json({ message: "Сингулярність поглинула ваші гроші. Ви нічого не отримали." }, { status: 400 });
      }
    }

    switch (caseType) {
      case "TRASH":
        if (rand < 0.8) return NextResponse.json({ message: "Кейс був порожній." }, { status: 400 }); // 80% nothing
        rarity = "COMMON"; hashRate = 50 + Math.random() * 50; break;
      case "BRONZE":
        rarity = rand < 0.8 ? "COMMON" : "RARE";
        hashRate = rarity === "COMMON" ? 80 + Math.random() * 40 : 150 + Math.random() * 50;
        break;
      case "SILVER":
        rarity = rand < 0.6 ? "COMMON" : (rand < 0.95 ? "RARE" : "EPIC");
        hashRate = rarity === "COMMON" ? 90 + Math.random() * 50 : (rarity === "RARE" ? 160 + Math.random() * 60 : 300 + Math.random() * 100);
        break;
      case "GOLD":
        rarity = rand < 0.5 ? "RARE" : (rand < 0.9 ? "EPIC" : "LEGENDARY");
        hashRate = rarity === "RARE" ? 180 + Math.random() * 80 : (rarity === "EPIC" ? 350 + Math.random() * 100 : 700 + Math.random() * 200);
        break;
      case "DIAMOND":
        rarity = rand < 0.7 ? "EPIC" : "LEGENDARY";
        hashRate = rarity === "EPIC" ? 400 + Math.random() * 150 : 800 + Math.random() * 300;
        break;
      case "RADIOACTIVE":
        rarity = rand < 0.4 ? "EPIC" : "LEGENDARY";
        hashRate = 600 + Math.random() * 600; // Wild variance
        break;
      case "ALIEN":
        rarity = rand < 0.2 ? "EPIC" : "LEGENDARY";
        hashRate = 1200 + Math.random() * 500;
        break;
      case "PRESIDENTIAL":
        rarity = "LEGENDARY";
        hashRate = 2000 + Math.random() * 1000;
        break;
      case "DARK_MATTER":
        rarity = rand < 0.9 ? "LEGENDARY" : "BOSS";
        hashRate = 5000 + Math.random() * 2000;
        break;
      case "ANICHKIN_SINGULARITY":
        rarity = "ANICHKIN";
        hashRate = 15000;
        break;
      case "QUANTUM":
        rarity = "BOSS";
        hashRate = 25000 + Math.random() * 10000;
        break;
      case "TIME_MATRIX":
        rarity = "BOSS";
        hashRate = 60000 + Math.random() * 20000;
        break;
      case "TITAN":
        rarity = "BOSS";
        hashRate = 250000 + Math.random() * 50000;
        break;
      case "UNIVERSE":
        rarity = "BOSS";
        hashRate = 1000000 + Math.random() * 500000;
        break;
      case "ABSOLUTE":
        rarity = "BOSS";
        hashRate = 5000000 + Math.random() * 5000000;
        break;
      default:
        rarity = "COMMON"; hashRate = 100;
    }

    const newWorm = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: price } }
      });
      return tx.worm.create({
        data: {
          name: `${caseType.charAt(0)}${caseType.slice(1).toLowerCase()} В'язень #${Math.floor(Math.random() * 9999)}`,
          rarity,
          hashRate: Math.round(hashRate),
          ownerId: userId,
          role: "MINER"
        }
      });
    });

    return NextResponse.json({ worm: newWorm, message: "Відкрито!" });
  } catch (error: any) {
    return NextResponse.json({ message: "Помилка сервера" }, { status: 500 });
  }
}
