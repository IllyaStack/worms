import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

const db = prisma as any;
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const petitions = await db.petition.findMany({
      where: {
        status: { in: ["COLLECTING", "DELIVERED"] }
      },
      include: {
        author: { select: { username: true } },
        signatures: true
      },
      orderBy: { createdAt: "desc" }
    });

    const activePetitions = petitions.map((p: any) => {
      const hasSigned = userId ? p.signatures.some((s: any) => s.userId === userId) : false;
      return {
        id: p.id,
        title: p.title,
        description: p.description,
        targetType: p.targetType,
        status: p.status,
        createdAt: p.createdAt,
        expiresAt: p.expiresAt,
        signaturesCount: p.signatures.length,
        signaturesNeeded: p.signaturesNeeded,
        authorUsername: p.author?.username || "Невідомо",
        hasSigned,
        presidentResponse: p.presidentResponse,
        respondedAt: p.respondedAt
      };
    });

    return NextResponse.json({ petitions: activePetitions });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка завантаження петицій" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Необхідна авторизація" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, title, description, targetType, petitionId, presidentResponse } = await req.json();

    // 1. CREATE_PETITION
    if (action === "CREATE_PETITION") {
      if (!title || !description || !targetType) {
        return NextResponse.json({ message: "Всі поля обов'язкові для заповнення" }, { status: 400 });
      }

      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < 500) {
        return NextResponse.json({ message: "Недостатньо коштів на балансі (вартість: 500 Dirt)" }, { status: 400 });
      }

      const activePlayersCount = await db.user.count({
        where: {
          lastActiveAt: { gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      });
      const signaturesNeeded = Math.max(5, Math.floor(activePlayersCount * 0.3));
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 48);

      await db.$transaction([
        db.user.update({
          where: { id: userId },
          data: { balance: { decrement: 500 } }
        }),
        db.petition.create({
          data: {
            title,
            description,
            targetType,
            authorId: userId,
            status: "COLLECTING",
            signaturesNeeded,
            expiresAt
          }
        })
      ]);

      return NextResponse.json({ message: "✅ Петицію успішно створено та опубліковано!" });
    }

    // 2. SIGN_PETITION
    if (action === "SIGN_PETITION") {
      if (!petitionId) return NextResponse.json({ message: "Не вказано петицію" }, { status: 400 });

      const petition = await db.petition.findUnique({
        where: { id: petitionId },
        include: { signatures: true }
      });

      if (!petition || petition.status !== "COLLECTING") {
        return NextResponse.json({ message: "Петиція не активна або не знайдена" }, { status: 404 });
      }

      if (petition.authorId === userId) {
        return NextResponse.json({ message: "Ви не можете підписати власну петицію" }, { status: 400 });
      }

      const hasSigned = petition.signatures.some((s: any) => s.userId === userId);
      if (hasSigned) {
        return NextResponse.json({ message: "Ви вже підписали цю петицію" }, { status: 400 });
      }

      const newSignaturesCount = petition.signatures.length + 1;
      const willBeDelivered = newSignaturesCount >= petition.signaturesNeeded;

      const txOps = [
        db.petitionSignature.create({
          data: {
            petitionId,
            userId
          }
        })
      ];
      if (willBeDelivered) {
        txOps.push(
          db.petition.update({
            where: { id: petitionId },
            data: { status: "DELIVERED" }
          })
        );
      }
      await db.$transaction(txOps);

      return NextResponse.json({ 
        message: willBeDelivered 
          ? "✅ Ваш голос став вирішальним! Петиція передана на розгляд Президенту." 
          : "✅ Ви успішно підписали петицію!" 
      });
    }

    // 3. RESPOND_PETITION
    if (action === "RESPOND_PETITION") {
      if (!petitionId || !presidentResponse) {
        return NextResponse.json({ message: "Необхідно вказати петицію та текст відповіді" }, { status: 400 });
      }

      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (!gov) return NextResponse.json({ message: "Уряд не знайдено" }, { status: 500 });

      if (userId !== gov.presidentUserId && !gov.presidentIsAI) {
        return NextResponse.json({ message: "Тільки Президент може відповідати на петиції" }, { status: 403 });
      }

      const petition = await db.petition.findUnique({ where: { id: petitionId } });
      if (!petition || petition.status !== "DELIVERED") {
        return NextResponse.json({ message: "Петиція не доступна для відповіді" }, { status: 400 });
      }

      await db.petition.update({
        where: { id: petitionId },
        data: {
          presidentResponse,
          respondedAt: new Date()
        }
      });

      return NextResponse.json({ message: "✅ Відповідь на петицію успішно опублікована!" });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка обробки запиту" }, { status: 500 });
  }
}
