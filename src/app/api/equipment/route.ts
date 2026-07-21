import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

async function ensureEquipmentReplenished() {
  try {
    const count = await prisma.equipment.count({ where: { isForSale: true, ownerId: null } });
    if (count < 6) {
      const templates = [
        { name: "Типова Лопата", bonusRate: 2, price: 150 },
        { name: "Посилена Шолом-Лопата", bonusRate: 5, price: 400 },
        { name: "Електричний Бур", bonusRate: 12, price: 1000 },
        { name: "Нітро-Гумусний Покращувач", bonusRate: 25, price: 2500 },
        { name: "Лазерний Рихлитель 3000", bonusRate: 55, price: 6000 }
      ];

      const needed = 6 - count;
      const newItems = [];
      for (let i = 0; i < needed; i++) {
        const item = templates[Math.floor(Math.random() * templates.length)];
        newItems.push({
          name: `${item.name} #${Math.floor(Math.random() * 999)}`,
          bonusRate: item.bonusRate,
          price: item.price,
          isForSale: true,
          ownerId: null
        });
      }
      await prisma.equipment.createMany({ data: newItems });
    }
  } catch (e) {}
}

export async function GET() {
  await ensureEquipmentReplenished();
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
