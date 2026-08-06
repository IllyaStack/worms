import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    
    const userId = (session.user as any).id;
    const myWorms = await prisma.worm.findMany({
      where: { ownerId: userId },
      include: { equipment: true, facility: true, consumerEquip: true },
      orderBy: { hashRate: 'desc' }
    });
    const stateRes = await prisma.stateResource.findUnique({ where: { id: "singleton" } });
    const foodPrice = stateRes?.foodPrice || 5.0;

    const decrees = await prisma.presidentialDecree.findMany({
      where: { isActive: true, isVetoed: false }
    });
    const hasFoodSubsidy = decrees.some(d => d.effectType === "FOOD_SUBSIDY");

    return NextResponse.json({ worms: myWorms, foodPrice, hasFoodSubsidy });
  } catch (error) {
    return NextResponse.json({ message: "Error fetching inventory" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    
    const userId = (session.user as any).id;
    const body = await req.json();
    const { wormId, wagePercent, facilityId, action } = body;

    if (action === "AUTO_WAGE") {
      try {
        const myWorms = await prisma.worm.findMany({ where: { ownerId: userId } });
        const updates = myWorms.map(w => {
          const expectedWage = w.rarity === "COMMON" ? 3.0 : w.rarity === "RARE" ? 6.0 : w.rarity === "EPIC" ? 12.0 : w.rarity === "LEGENDARY" ? 25.0 : 50.0;
          const requiredPercent = Math.ceil((expectedWage / Math.max(1, w.hashRate || 1)) * 100);
          const finalPercent = Math.min(75, Math.max(5, requiredPercent || 5));
          return prisma.worm.update({
            where: { id: w.id },
            data: { wagePercent: finalPercent }
          });
        });
        await Promise.all(updates);
        return NextResponse.json({ message: "Усім черв'якам встановлено мінімально необхідну зарплату!" });
      } catch (e: any) {
        return NextResponse.json({ message: `Помилка AUTO_WAGE: ${e.message}` }, { status: 500 });
      }
    }

    if (action === "AUTO_ASSIGN") {
      try {
        const unemployedWorms = await prisma.worm.findMany({ where: { ownerId: userId, facilityId: null } });
        if (unemployedWorms.length === 0) return NextResponse.json({ message: "У вас немає безробітних черв'яків!" });

        const stateFacilities = await (prisma as any).stateFacility.findMany({
          include: { assignedWorms: true }
        });

        let assignedCount = 0;
        const updates = [];
        for (const worm of unemployedWorms) {
          const fac = stateFacilities.find((f: any) => f.assignedWorms.length < f.capacity);
          if (fac) {
            updates.push(prisma.worm.update({ where: { id: worm.id }, data: { facilityId: fac.id } }));
            fac.assignedWorms.push(worm);
            assignedCount++;
          }
        }
        await Promise.all(updates);
        return NextResponse.json({ message: `Успішно влаштовано ${assignedCount} черв'яків!` });
      } catch (e: any) {
        return NextResponse.json({ message: `Помилка AUTO_ASSIGN: ${e.message}` }, { status: 500 });
      }
    }

    const worm = await prisma.worm.findUnique({ where: { id: wormId } });
    if (!worm || worm.ownerId !== userId) {
      return NextResponse.json({ message: "Немає доступу до цього черв'яка" }, { status: 403 });
    }

    if (action === "ASSIGN_FACILITY") {
      if (!facilityId) {
        // Зняти з роботи
        const updated = await (prisma as any).worm.update({
          where: { id: wormId },
          data: { facilityId: null }
        });
        return NextResponse.json({ message: "Черв'яка знято з роботи (безробітний)", worm: updated });
      }

      const fac = await (prisma as any).stateFacility.findUnique({
        where: { id: facilityId },
        include: { assignedWorms: true }
      });
      if (!fac) return NextResponse.json({ message: "Споруду не знайдено" }, { status: 404 });

      if (fac.assignedWorms.length >= fac.capacity) {
        return NextResponse.json({ message: `⚠️ Споруда "${fac.name}" заповнена на максимум (${fac.capacity}/${fac.capacity} місць)! Чекайте побудови нової споруди Урядом.` }, { status: 400 });
      }

      const updated = await (prisma as any).worm.update({
        where: { id: wormId },
        data: { facilityId }
      });

      return NextResponse.json({ message: `✅ Черв'яка успішно направили працювати на об'єкт "${fac.name}"!`, worm: updated });
    }

    if (wagePercent !== undefined) {
      const updated = await (prisma as any).worm.update({
        where: { id: wormId },
        data: { wagePercent: Math.min(75, Math.max(5, Number(wagePercent))) }
      });
      return NextResponse.json(updated);
    }

    if (action === "KILL") {
      await prisma.worm.delete({ where: { id: wormId } });
      return NextResponse.json({ message: "Черв'яка вбито ☠️" });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || error.toString() || "Помилка оновлення" }, { status: 500 });
  }
}
