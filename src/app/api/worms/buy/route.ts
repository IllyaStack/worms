import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    
    const { wormId } = await req.json();
    if (!wormId) return NextResponse.json({ message: "Missing wormId" }, { status: 400 });

    const userId = (session.user as any).id;

    const result = await prisma.$transaction(async (tx) => {
      const worm = await tx.worm.findUnique({ where: { id: wormId } });
      if (!worm || !worm.isForSale || worm.ownerId) throw new Error("Черв'як недоступний для покупки");
      if (!worm.price) throw new Error("Черв'як не має ціни");

      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < worm.price) throw new Error("Недостатньо коштів на балансі");

      // Віднімаємо баланс
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: worm.price } }
      });

      // Передаємо черв'яка користувачу
      const updatedWorm = await tx.worm.update({
        where: { id: wormId },
        data: { isForSale: false, ownerId: userId, price: null }
      });

      return updatedWorm;
    });

    return NextResponse.json({ message: "Покупка успішна", worm: result });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка при покупці" }, { status: 400 });
  }
}
