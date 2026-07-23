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
    return NextResponse.json(myWorms);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching inventory" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    
    const userId = (session.user as any).id;
    const { wormId, wagePercent } = await req.json();

    const worm = await prisma.worm.findUnique({ where: { id: wormId } });
    if (!worm || worm.ownerId !== userId) {
      return NextResponse.json({ message: "Немає доступу" }, { status: 403 });
    }

    const updated = await (prisma as any).worm.update({
      where: { id: wormId },
      data: { wagePercent: Math.min(75, Math.max(5, Number(wagePercent))) }
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ message: "Помилка оновлення зарплати" }, { status: 500 });
  }
}
