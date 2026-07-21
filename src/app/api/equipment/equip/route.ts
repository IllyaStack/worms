import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { equipmentId, wormId } = await req.json(); // Якщо wormId null, то знімаємо

    const equip = await prisma.equipment.findUnique({ where: { id: equipmentId } });
    if (!equip || equip.ownerId !== userId) return NextResponse.json({ message: "Invalid equipment" }, { status: 400 });

    if (!wormId) {
      await prisma.worm.updateMany({ where: { equipmentId }, data: { equipmentId: null } });
      return NextResponse.json({ message: "Unequipped" });
    }

    const worm = await prisma.worm.findUnique({ where: { id: wormId } });
    if (!worm || worm.ownerId !== userId) return NextResponse.json({ message: "Invalid worm" }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.worm.updateMany({ where: { equipmentId }, data: { equipmentId: null } });
      await tx.worm.update({ where: { id: wormId }, data: { equipmentId } });
    });

    return NextResponse.json({ message: "Equipped" });
  } catch (error: any) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
