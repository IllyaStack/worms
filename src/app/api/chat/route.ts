import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "GLOBAL";

    let whereClause: any = { type };

    if (type === "COALITION") {
      if (!userId) return NextResponse.json({ message: "Увійдіть для доступу до чату" }, { status: 401 });
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { coalitionId: true } });
      if (!user?.coalitionId) {
        return NextResponse.json({ message: "Ви не перебуваєте в коаліції" }, { status: 403 });
      }
      whereClause.coalitionId = user.coalitionId;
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

    const { text, type, receiverId } = await req.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ message: "Повідомлення не може бути порожнім" }, { status: 400 });
    }

    let targetCoalitionId: string | null = null;
    const targetType = type || "GLOBAL";

    if (targetType === "COALITION") {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { coalitionId: true } });
      if (!user?.coalitionId) {
        return NextResponse.json({ message: "Ви повинні бути членом коаліції, щоб користуватися коаліційним чатом!" }, { status: 403 });
      }
      targetCoalitionId = user.coalitionId;
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderId: userId,
        text,
        type: targetType,
        receiverId: receiverId || null,
        coalitionId: targetCoalitionId
      },
      include: { sender: { select: { username: true } } }
    });

    return NextResponse.json(message);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
