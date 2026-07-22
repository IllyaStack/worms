import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { searchParams } = new URL(req.url);
    const tradeOfferId = searchParams.get("tradeOfferId");

    if (!tradeOfferId) return NextResponse.json({ message: "Missing tradeOfferId" }, { status: 400 });

    const offer = await prisma.tradeOffer.findUnique({
      where: { id: tradeOfferId },
      include: {
        sender: { select: { id: true, username: true } },
        receiver: { select: { id: true, username: true } },
        chatMessages: {
          include: { sender: { select: { id: true, username: true } } },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!offer) return NextResponse.json({ message: "Trade offer not found" }, { status: 404 });

    if (offer.senderId !== userId && offer.receiverId !== userId) {
      return NextResponse.json({ message: "Access denied" }, { status: 403 });
    }

    return NextResponse.json(offer);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { tradeOfferId, text } = await req.json();

    if (!tradeOfferId || !text || text.trim().length === 0) {
      return NextResponse.json({ message: "Невірний запит або порожній текст" }, { status: 400 });
    }

    const offer = await prisma.tradeOffer.findUnique({ where: { id: tradeOfferId } });
    if (!offer) return NextResponse.json({ message: "Трейд не знайдено" }, { status: 404 });

    if (offer.senderId !== userId && offer.receiverId !== userId) {
      return NextResponse.json({ message: "Немає доступу до цього чату" }, { status: 403 });
    }

    // Заблоковано якщо статус не PENDING
    if (offer.status !== "PENDING") {
      return NextResponse.json({ message: "Трейд завершено! Чат заблоковано для нових повідомлень." }, { status: 400 });
    }

    const message = await (prisma as any).tradeMessage.create({
      data: {
        tradeOfferId,
        senderId: userId,
        text: text.trim()
      },
      include: { sender: { select: { id: true, username: true } } }
    });

    return NextResponse.json(message);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
