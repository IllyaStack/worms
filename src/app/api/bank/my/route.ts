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

    const banks = await prisma.bank.findMany({
      where: { ownerId: userId },
      include: {
        loans: { include: { user: { select: { username: true } } } },
        wormLoans: { include: { worm: { select: { name: true } } } }
      }
    });

    return NextResponse.json(banks);
  } catch (error: any) {
    return NextResponse.json({ message: "Помилка завантаження банку" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { bankId, interestRate, depositRate, action } = await req.json();

    const bank = await prisma.bank.findUnique({ where: { id: bankId } });
    if (!bank || bank.ownerId !== userId) {
      return NextResponse.json({ message: "Немає доступу до банку" }, { status: 403 });
    }

    if (action === "UPDATE_RATES") {
      const updated = await prisma.bank.update({
        where: { id: bankId },
        data: {
          interestRate: Math.max(1, Math.min(100, Number(interestRate))),
          depositRate: Math.max(0.1, Math.min(50, Number(depositRate)))
        }
      });
      return NextResponse.json({ message: "Ставки успішно оновлено!", bank: updated });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: "Помилка" }, { status: 500 });
  }
}
