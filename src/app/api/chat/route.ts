import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "GLOBAL";
    const coalitionId = searchParams.get("coalitionId");

    let whereClause: any = { type };
    if (type === "COALITION" && coalitionId) {
      whereClause.coalitionId = coalitionId;
    }

    const messages = await prisma.chatMessage.findMany({
      where: whereClause,
      include: { sender: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    return NextResponse.json(messages.reverse());
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { text, type, receiverId, coalitionId } = await req.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ message: "Повідомлення не може бути порожнім" }, { status: 400 });
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderId: userId,
        text,
        type: type || "GLOBAL",
        receiverId: receiverId || null,
        coalitionId: coalitionId || null
      },
      include: { sender: { select: { username: true } } }
    });

    return NextResponse.json(message);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
