import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        balance: true,
        _count: { select: { worms: true } }
      },
      orderBy: { balance: 'desc' }
    });
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
