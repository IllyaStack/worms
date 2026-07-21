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
    
    const { myWormId, marketWormId, marketEquipmentId } = await req.json();

    const myWorm = await prisma.worm.findUnique({ where: { id: myWormId } });
    if (!myWorm || myWorm.ownerId !== userId) return NextResponse.json({ message: "Invalid worm" }, { status: 400 });

    if (myWorm.rarity === Rarity.ANICHKIN) {
      if (marketWormId) {
        const marketWorm = await prisma.worm.findUnique({ where: { id: marketWormId } });
        if (!marketWorm || marketWorm.ownerId !== null || marketWorm.rarity === Rarity.BOSS) {
          return NextResponse.json({ message: "Invalid market worm" }, { status: 400 });
        }
        await prisma.$transaction([
          prisma.worm.delete({ where: { id: myWormId } }),
          prisma.worm.update({ where: { id: marketWormId }, data: { ownerId: userId, isForSale: false, price: null } })
        ]);
        return NextResponse.json({ message: "Анічкіна успішно обміняно на черв'яка!" });
      } else if (marketEquipmentId) {
        const equip = await prisma.equipment.findUnique({ where: { id: marketEquipmentId } });
        if (!equip || equip.ownerId !== null) return NextResponse.json({ message: "Invalid equipment" }, { status: 400 });
        
        await prisma.$transaction([
          prisma.worm.delete({ where: { id: myWormId } }),
          prisma.equipment.update({ where: { id: marketEquipmentId }, data: { ownerId: userId, isForSale: false, price: null } })
        ]);
        return NextResponse.json({ message: "Анічкіна успішно обміняно на екіпіровку!" });
      }
    }

    return NextResponse.json({ message: "Тільки Анічкін може бути обміняний таким чином" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
