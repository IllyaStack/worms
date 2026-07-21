import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { Rarity } from "@/generated/prisma/client";

const rarityHierarchy = [Rarity.COMMON, Rarity.RARE, Rarity.EPIC, Rarity.LEGENDARY];

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { wormIds } = await req.json();
    if (!wormIds || wormIds.length !== 3) return NextResponse.json({ message: "Потрібно рівно 3 черв'яка для крафту" }, { status: 400 });

    const worms = await prisma.worm.findMany({ where: { id: { in: wormIds } } });
    if (worms.length !== 3 || worms.some(w => w.ownerId !== userId)) {
      return NextResponse.json({ message: "Невірні черв'яки" }, { status: 400 });
    }

    const firstRarity = worms[0].rarity;
    if (worms.some(w => w.rarity !== firstRarity) || firstRarity === Rarity.BOSS || firstRarity === Rarity.ANICHKIN || firstRarity === Rarity.LEGENDARY || firstRarity === Rarity.CHARLIE_KIRKA) {
      return NextResponse.json({ message: "Цих черв'яків неможливо скрафтити" }, { status: 400 });
    }

    const nextRarityIndex = rarityHierarchy.indexOf(firstRarity) + 1;
    const nextRarity = rarityHierarchy[nextRarityIndex];

    const result = await prisma.$transaction(async (tx) => {
      await tx.worm.deleteMany({ where: { id: { in: wormIds } } });
      
      const newHashRate = worms.reduce((acc, w) => acc + w.hashRate, 0) * 1.5; 
      const names = ["Синтезований", "Штучний", "Гібрид", "Мутант", "Омега"];
      const newWorm = await tx.worm.create({
        data: {
          name: names[Math.floor(Math.random() * names.length)] + " " + Math.floor(Math.random() * 1000),
          rarity: nextRarity,
          hashRate: Math.round(newHashRate * 10) / 10,
          ownerId: userId,
          isForSale: false,
        }
      });
      return newWorm;
    });

    return NextResponse.json({ message: "Крафт успішний", worm: result });
  } catch (error) {
    return NextResponse.json({ message: "Помилка крафту" }, { status: 500 });
  }
}
