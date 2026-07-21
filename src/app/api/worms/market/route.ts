import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const marketWorms = await prisma.worm.findMany({
      where: { isForSale: true },
      include: { equipment: true, owner: { select: { id: true, username: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(marketWorms);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching market" }, { status: 500 });
  }
}
