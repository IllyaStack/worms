import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  const marketEquip = await prisma.equipment.findMany({ where: { isForSale: true, ownerId: null } });
  return NextResponse.json(marketEquip);
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { equipmentId } = await req.json();

    const result = await prisma.$transaction(async (tx) => {
      const equip = await tx.equipment.findUnique({ where: { id: equipmentId } });
      if (!equip || !equip.isForSale || equip.ownerId) throw new Error("Equipment not available");

      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < equip.price!) throw new Error("Not enough balance");

      await tx.user.update({ where: { id: userId }, data: { balance: { decrement: equip.price! } } });
      const updatedEquip = await tx.equipment.update({
        where: { id: equipmentId },
        data: { isForSale: false, ownerId: userId, price: null }
      });
      return updatedEquip;
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
