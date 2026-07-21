import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { name, interestRate, initialReserve } = await req.json();

    const cost = 50000;
    const reserve = Number(initialReserve) || 10000;
    const totalNeeded = cost + reserve;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.balance < totalNeeded) {
      return NextResponse.json({ message: `Недостатньо коштів! Потрібно ${totalNeeded} Dirt (50k франшиза + ${reserve} резерв).` }, { status: 400 });
    }

    const bank = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: totalNeeded } }
      });

      const newBank = await tx.bank.create({
        data: {
          name: name || `${session.user?.name || 'Player'}'s Bank`,
          reserve,
          interestRate: Number(interestRate) || 8.0,
          ownerId: userId
        }
      });

      return newBank;
    });

    await prisma.news.create({
      data: {
        title: `🏦 Засновано новий Приватний Банк: ${bank.name}!`,
        content: `Гравець ${session.user?.name || 'Player'} створив комерційний банк з резервом у ${reserve} Dirt під контролем Центрабанку.`,
        category: "BANK"
      }
    });

    return NextResponse.json(bank);
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
