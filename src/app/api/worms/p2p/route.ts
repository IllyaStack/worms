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
    return NextResponse.json(p2pWorms);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
