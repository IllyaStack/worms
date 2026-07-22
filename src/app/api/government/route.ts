import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { ensureGovernmentAndElections, checkDecreeVetoStatus } from "@/lib/presidentEngine";

export const dynamic = 'force-dynamic';

const db = prisma as any;

export async function GET() {
  try {
    await ensureGovernmentAndElections();

    let session = null;
    let userId: string | null = null;
    try {
      session = await getServerSession(authOptions);
      userId = (session?.user as any)?.id || null;
    } catch (e) {}

    const [gov, candidates, activeDecrees, allDecrees, totalPlayers] = await Promise.all([
      db.government.findUnique({ where: { id: "singleton" } }),
      db.presidentCandidate.findMany({ orderBy: { votesCount: 'desc' } }),
      db.presidentialDecree.findMany({
        where: { expiresAt: { gt: new Date() } },
        include: { votes: true },
        orderBy: { createdAt: 'desc' }
      }),
      db.presidentialDecree.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' }
      }),
      db.user.count()
    ]);

    let myPresidentVote = null;
    if (userId) {
      myPresidentVote = await db.presidentVote.findUnique({ where: { userId } });
    }

    const decreesWithVetoStats = activeDecrees.map((d: any) => {
      const vetoVotesCount = d.votes ? d.votes.filter((v: any) => v.voteType === "VETO").length : 0;
      const vetoPercentage = totalPlayers > 0 ? Math.round((vetoVotesCount / totalPlayers) * 100) : 0;
      const myVote = userId ? d.votes?.find((v: any) => v.userId === userId)?.voteType || null : null;

      return {
        ...d,
        vetoVotesCount,
        vetoPercentage,
        totalPlayers,
        myVote
      };
    });

    return NextResponse.json({
      government: gov,
      candidates,
      myPresidentVote,
      activeDecrees: decreesWithVetoStats,
      allDecreesHistory: allDecrees,
      totalPlayers
    });
  } catch (error: any) {
    console.error("GOVERNMENT GET ERROR:", error);
    return NextResponse.json({ message: error?.message || "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Необхідно увійти у систему" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, candidateId, decreeId, voteType } = await req.json();

    // 🗳️ 1. ГОЛОСУВАННЯ НА 24-ГОДИННИХ ВИБОРАХ ПРЕЗИДЕНТА
    if (action === "VOTE_ELECTION") {
      if (!candidateId) return NextResponse.json({ message: "Оберіть кандидата" }, { status: 400 });

      const candidate = await db.presidentCandidate.findUnique({ where: { id: candidateId } });
      if (!candidate) return NextResponse.json({ message: "Кандидата не знайдено" }, { status: 404 });

      const existingVote = await db.presidentVote.findUnique({ where: { userId } });
      if (existingVote) {
        return NextResponse.json({ message: "Ви вже віддали свій голос на цих виборах!" }, { status: 400 });
      }

      await db.$transaction([
        db.presidentVote.create({
          data: { userId, candidateId }
        }),
        db.presidentCandidate.update({
          where: { id: candidateId },
          data: { votesCount: { increment: 1 } }
        })
      ]);

      return NextResponse.json({ message: `✅ Ваш голос успішно віддано за кандидата "${candidate.name}"!` });
    }

    // 🗳️ 2. ГОЛОСУВАННЯ ЗА ДЕМОКРАТИЧНЕ ВЕТО ПРОТИ УКАЗУ
    if (action === "VOTE_VETO") {
      if (!decreeId) return NextResponse.json({ message: "Оберіть указ" }, { status: 400 });

      const decree = await db.presidentialDecree.findUnique({ where: { id: decreeId } });
      if (!decree || decree.isVetoed) {
        return NextResponse.json({ message: "Указ не знайдено або вже скасовано ВЕТО!" }, { status: 400 });
      }

      await db.decreeVote.upsert({
        where: { userId_decreeId: { userId, decreeId } },
        update: { voteType: voteType || "VETO" },
        create: { userId, decreeId, voteType: voteType || "VETO" }
      });

      const vetoResult = await checkDecreeVetoStatus(decreeId);

      if (vetoResult.vetoed) {
        return NextResponse.json({
          message: `🚫 ДЕМОКРАТИЧНЕ ВЕТО ПРИЙНЯТО! Понад 50% гравців проголосували ПРОТИ. Указ "${decree.title}" анульовано!`
        });
      }

      return NextResponse.json({
        message: `✅ Ваш голос проти Указу зараховано! (Поточний прогрес ВЕТО: ${vetoResult.percentage.toFixed(1)}%)`
      });
    }

    // 💼 3. ЛОБІЮВАННЯ УКАЗУ ПРЕЗИДЕНТА КОАЛІЦІЄЮ
    if (action === "LOBBY_DECREE") {
      const user = await db.user.findUnique({
        where: { id: userId },
        include: { coalition: true }
      });

      if (!user?.coalition) {
        return NextResponse.json({ message: "Ви не перебуваєте в коаліції" }, { status: 400 });
      }

      if (user.coalitionRole !== "LEADER") {
        return NextResponse.json({ message: "Лише лідер коаліції може лобіювати укази уряду" }, { status: 403 });
      }

      const LOBBY_FEE = 5000;
      if (user.coalition.treasury < LOBBY_FEE) {
        return NextResponse.json({ message: `У казначействі коаліції недостньо коштів (потрібно ${LOBBY_FEE} Dirt)` }, { status: 400 });
      }

      await db.coalition.update({
        where: { id: user.coalition.id },
        data: {
          treasury: { decrement: LOBBY_FEE },
          lobbyingPower: { increment: LOBBY_FEE }
        }
      });

      await db.government.update({
        where: { id: "singleton" },
        data: { approvalRating: { increment: 5.0 } }
      });

      return NextResponse.json({ message: `💼 Коаліція "${user.coalition.name}" успішно виділила 5,000 Dirt на лобіювання уряду!` });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка" }, { status: 400 });
  }
}
