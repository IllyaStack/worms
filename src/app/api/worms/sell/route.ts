import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { wormId, price, isForSale } = await req.json();

    const worm = await prisma.worm.findUnique({ where: { id: wormId } });
    if (!worm || worm.ownerId !== userId) {
      return NextResponse.json({ message: "Черв'яка не знайдено або ви не власник" }, { status: 400 });
    }

    const updatedWorm = await prisma.worm.update({
      where: { id: wormId },
      data: {
        isForSale: Boolean(isForSale),
        price: isForSale ? Number(price) : null
      }
    });

    return NextResponse.json({ message: isForSale ? "Черв'яка виставлено на ринок!" : "Знято з продажу", worm: updatedWorm });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
