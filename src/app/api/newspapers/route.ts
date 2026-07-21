import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const newspapers = await prisma.newspaper.findMany({
      include: {
        articles: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        owner: { select: { username: true } }
      }
    });

    return NextResponse.json(newspapers);
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, name, newspaperId, articleId, title, content, isFake } = await req.json();

    // Створення власної газети (10,000 Dirt)
    if (action === "CREATE") {
      if (!name || name.trim().length < 3) {
        return NextResponse.json({ message: "Назва газети має бути від 3 символів" }, { status: 400 });
      }

      const cost = 10000;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < cost) {
        return NextResponse.json({ message: `Недостатньо коштів! Франшиза видавництва коштує ${cost} Dirt.` }, { status: 400 });
      }

      const paper = await prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: userId }, data: { balance: { decrement: cost } } });
        return await tx.newspaper.create({
          data: {
            name,
            ownerId: userId,
            isOfficial: false
          }
        });
      });

      return NextResponse.json(paper);
    }

    // Публікація статті у власній газеті
    if (action === "PUBLISH") {
      const paper = await prisma.newspaper.findUnique({ where: { id: newspaperId } });
      if (!paper || paper.ownerId !== userId) {
        return NextResponse.json({ message: "Ви не є власником цієї газети" }, { status: 400 });
      }
      if (paper.isClosed) {
        return NextResponse.json({ message: "Газету закрито регулятором за скарги! Сплатіть штраф для відновлення." }, { status: 400 });
      }

      const article = await prisma.article.create({
        data: {
          newspaperId,
          title,
          content,
          category: isFake ? "YELLOW" : "FINANCE",
          isFake: Boolean(isFake)
        }
      });

      return NextResponse.json(article);
    }

    // Подати скаргу на фейкову статтю
    if (action === "REPORT") {
      const article = await prisma.article.findUnique({ where: { id: articleId }, include: { newspaper: true } });
      if (!article) return NextResponse.json({ message: "Статтю не знайдено" }, { status: 400 });

      const updatedArticle = await prisma.article.update({
        where: { id: articleId },
        data: { reportsCount: { increment: 1 } }
      });

      // Якщо скарг > 3 і стаття фейкова — ЦБ закриває газету
      if (updatedArticle.reportsCount >= 3 && article.isFake && !article.newspaper.isOfficial) {
        await prisma.newspaper.update({
          where: { id: article.newspaperId },
          data: { isClosed: true }
        });

        await prisma.news.create({
          data: {
            title: `⚖️ ЦБ призупинив випуск газети '${article.newspaper.name}'!`,
            content: `Через масові скарги читачів та розповсюдження фейків випуск газети '${article.newspaper.name}' припинено регулятором.`,
            category: "CB"
          }
        });
      }

      return NextResponse.json({ message: "Дякуємо! Скаргу прийнято регулятором." });
    }

    // Відкупитися / Сплатити штраф ЦБ за закриту газету (15,000 Dirt)
    if (action === "PAY_FINE") {
      const paper = await prisma.newspaper.findUnique({ where: { id: newspaperId } });
      if (!paper || paper.ownerId !== userId || !paper.isClosed) {
        return NextResponse.json({ message: "Невірний запит" }, { status: 400 });
      }

      const fine = 15000;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < fine) {
        return NextResponse.json({ message: `Штраф регулятора становить ${fine} Dirt.` }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { balance: { decrement: fine } } }),
        prisma.newspaper.update({ where: { id: newspaperId }, data: { isClosed: false } }),
        prisma.centralBank.update({ where: { id: "singleton" }, data: { bailoutFund: { increment: fine } } })
      ]);

      return NextResponse.json({ message: "Штраф сплачено! Газету розблоковано регулятором." });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Error" }, { status: 400 });
  }
}
