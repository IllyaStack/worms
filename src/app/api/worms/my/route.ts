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
      include: { equipment: true },
      orderBy: { hashRate: 'desc' }
    });
    return NextResponse.json(myWorms);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching inventory" }, { status: 500 });
  }
}
