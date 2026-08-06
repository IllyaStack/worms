import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const p2pWorms = await prisma.worm.findMany({
      where: { isForSale: true, ownerId: { not: null } },
      include: { equipment: true, owner: { select: { id: true, username: true } } },
      orderBy: { updatedAt: 'desc' }
    });
    const stateRes = await prisma.stateResource.findUnique({ where: { id: "singleton" } });
    const foodPrice = stateRes?.foodPrice || 5.0;

    const decrees = await prisma.presidentialDecree.findMany({
      where: { isActive: true, isVetoed: false }
    });
    const hasFoodSubsidy = decrees.some(d => d.effectType === "FOOD_SUBSIDY");

    return NextResponse.json({ worms: p2pWorms, foodPrice, hasFoodSubsidy });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
