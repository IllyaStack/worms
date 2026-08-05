import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

const db = prisma as any;
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const seats = await db.parliamentSeat.findMany({
      include: {
        coalition: {
          select: {
            name: true,
            leaderId: true,
            members: { select: { id: true } }
          }
        }
      }
    });

    const activeBills = await db.parliamentBill.findMany({
      where: { status: "PENDING" },
      include: { votes: true }
    });

    const billHistory = await db.parliamentBill.findMany({
      orderBy: { createdAt: "desc" },
      take: 20
    });

    const totalSeats = seats.reduce((acc: number, seat: any) => acc + (seat.seatCount || 0), 0);
    const quorum = Math.max(1, Math.floor(totalSeats * 0.5));

    return NextResponse.json({
      seats: seats.map((s: any) => ({
        ...s,
        coalitionName: s.coalition?.name,
        leaderId: s.coalition?.leaderId,
        memberCount: s.coalition?.members?.length || 0
      })),
      activeBills,
      billHistory,
      totalSeats,
      quorum
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка завантаження Парламенту" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Необхідна авторизація" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, title, description, effectType, effectValue, billId, voteType } = await req.json();

    const user = await db.user.findUnique({
      where: { id: userId },
      include: { coalition: true }
    });

    if (!user) return NextResponse.json({ message: "Користувача не знайдено" }, { status: 404 });

    // 1. SUBMIT_BILL
    if (action === "SUBMIT_BILL") {
      if (user.coalitionRole !== "LEADER") {
        return NextResponse.json({ message: "Тільки лідер коаліції може подавати законопроєкти" }, { status: 403 });
      }
      if (!title || !description || !effectType) {
        return NextResponse.json({ message: "Всі поля обов'язкові для заповнення" }, { status: 400 });
      }

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await db.parliamentBill.create({
        data: {
          title,
          description,
          effectType,
          effectValue: effectValue || null,
          status: "PENDING",
          expiresAt,
          votesFor: 0,
          votesAgainst: 0,
          votesAbstain: 0
        }
      });

      return NextResponse.json({ message: "✅ Законопроєкт успішно подано на розгляд Парламенту!" });
    }

    // 2. VOTE_BILL
    if (action === "VOTE_BILL") {
      if (user.coalitionRole !== "LEADER") {
        return NextResponse.json({ message: "Тільки лідер коаліції може голосувати від імені фракції" }, { status: 403 });
      }
      if (!billId || !voteType) {
        return NextResponse.json({ message: "Некоректні дані голосування" }, { status: 400 });
      }

      const seat = await db.parliamentSeat.findFirst({
        where: { coalitionId: user.coalitionId }
      });
      if (!seat) {
        return NextResponse.json({ message: "Ваша коаліція не має місць у Парламенті" }, { status: 403 });
      }

      const bill = await db.parliamentBill.findUnique({ where: { id: billId } });
      if (!bill || bill.status !== "PENDING") {
        return NextResponse.json({ message: "Законопроєкт не знайдено або голосування завершено" }, { status: 404 });
      }

      const existingVote = await db.billVote.findFirst({
        where: { billId, seatId: seat.id }
      });
      if (existingVote) {
        return NextResponse.json({ message: "Ваша фракція вже проголосувала" }, { status: 400 });
      }

      const weight = seat.seatCount || 0;
      await db.$transaction([
        db.billVote.create({
          data: {
            billId,
            seatId: seat.id,
            voteType,
            weight
          }
        }),
        db.parliamentBill.update({
          where: { id: billId },
          data: {
            votesFor: voteType === "FOR" ? { increment: weight } : undefined,
            votesAgainst: voteType === "AGAINST" ? { increment: weight } : undefined,
            votesAbstain: voteType === "ABSTAIN" ? { increment: weight } : undefined
          }
        })
      ]);

      return NextResponse.json({ message: "✅ Ваш голос успішно враховано Парламентом!" });
    }

    // 3. INITIATE_IMPEACHMENT
    if (action === "INITIATE_IMPEACHMENT") {
      if (user.coalitionRole !== "LEADER") {
        return NextResponse.json({ message: "Тільки лідер коаліції може ініціювати імпічмент" }, { status: 403 });
      }
      const seats = await db.parliamentSeat.findMany();
      const totalSeats = seats.reduce((acc: number, s: any) => acc + (s.seatCount || 0), 0);
      const mySeat = seats.find((s: any) => s.coalitionId === user.coalitionId);
      const mySeatCount = mySeat?.seatCount || 0;

      if (mySeatCount < totalSeats * 0.5) {
        return NextResponse.json({ message: "Для ініціації процедури імпічменту ваша фракція повинна контролювати не менше 50% місць" }, { status: 400 });
      }

      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov?.impeachmentActive) {
        return NextResponse.json({ message: "Процедура імпічменту вже активна" }, { status: 400 });
      }

      const endsAt = new Date();
      endsAt.setHours(endsAt.getHours() + 36);

      await db.$transaction([
        db.government.update({
          where: { id: "singleton" },
          data: {
            impeachmentActive: true,
            impeachmentEndsAt: endsAt
          }
        }),
        db.impeachmentVote.deleteMany()
      ]);

      return NextResponse.json({ message: "⚠️ Процедуру імпічменту Президента офіційно розпочато Парламентом!" });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка обробки запиту" }, { status: 500 });
  }
}
