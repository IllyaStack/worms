import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const incoming = await prisma.tradeOffer.findMany({
      where: { receiverId: userId, status: "PENDING" },
      include: { offeredWorm: true, requestedWorm: true, sender: true }
    });
    
    const outgoing = await prisma.tradeOffer.findMany({
      where: { senderId: userId, status: "PENDING" },
      include: { offeredWorm: true, requestedWorm: true, receiver: true }
    });

    return NextResponse.json({ incoming, outgoing });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { offeredWormId, requestedWormId, receiverId } = await req.json();

    const offeredWorm = await prisma.worm.findUnique({ where: { id: offeredWormId } });
    const requestedWorm = await prisma.worm.findUnique({ where: { id: requestedWormId } });

    if (!offeredWorm || offeredWorm.ownerId !== userId) return NextResponse.json({ message: "Invalid offered worm" }, { status: 400 });
    if (!requestedWorm || requestedWorm.ownerId !== receiverId) return NextResponse.json({ message: "Invalid requested worm" }, { status: 400 });

    const offer = await prisma.tradeOffer.create({
      data: { senderId: userId, receiverId, offeredWormId, requestedWormId }
    });

    return NextResponse.json(offer);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;
    
    const { offerId, action } = await req.json(); 

    const offer = await prisma.tradeOffer.findUnique({ where: { id: offerId } });
    if (!offer || offer.status !== "PENDING") {
      return NextResponse.json({ message: "Invalid offer" }, { status: 400 });
    }

    // Скасувати може тільки відправник
    if (action === "CANCEL") {
      if (offer.senderId !== userId) {
        return NextResponse.json({ message: "Лише відправник може скасувати пропозицію" }, { status: 403 });
      }
      await prisma.tradeOffer.update({ where: { id: offerId }, data: { status: "CANCELLED" } });
      return NextResponse.json({ message: "Скасовано" });
    }

    // Прийняти/Відхилити може лише отримувач
    if (offer.receiverId !== userId) {
      return NextResponse.json({ message: "Немає доступу" }, { status: 403 });
    }

    if (action === "REJECT") {
      await prisma.tradeOffer.update({ where: { id: offerId }, data: { status: "REJECTED" } });
      return NextResponse.json({ message: "Rejected" });
    }

    if (action === "ACCEPT") {
      await prisma.$transaction(async (tx) => {
        const ow = await tx.worm.findUnique({ where: { id: offer.offeredWormId } });
        const rw = await tx.worm.findUnique({ where: { id: offer.requestedWormId } });
        if (ow?.ownerId !== offer.senderId || rw?.ownerId !== offer.receiverId) {
          throw new Error("Worms are no longer available");
        }

        await tx.worm.update({ where: { id: ow.id }, data: { ownerId: offer.receiverId } });
        await tx.worm.update({ where: { id: rw.id }, data: { ownerId: offer.senderId } });
        await tx.tradeOffer.update({ where: { id: offerId }, data: { status: "ACCEPTED" } });
        
        await tx.tradeOffer.updateMany({
          where: {
            OR: [
              { offeredWormId: ow.id }, { requestedWormId: ow.id },
              { offeredWormId: rw.id }, { requestedWormId: rw.id }
            ],
            status: "PENDING",
            id: { not: offerId }
          },
          data: { status: "CANCELLED" }
        });
      });
      return NextResponse.json({ message: "Accepted" });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
