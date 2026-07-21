import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const equips = await prisma.equipment.findMany({
      where: { ownerId: userId },
      include: { worm: true }
    });

    return NextResponse.json(equips);
  } catch (error) {
    return NextResponse.json({ message: "Error fetching equipment" }, { status: 500 });
  }
}
