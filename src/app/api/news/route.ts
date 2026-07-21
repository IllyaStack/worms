import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const news = await prisma.news.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    return NextResponse.json(news);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
