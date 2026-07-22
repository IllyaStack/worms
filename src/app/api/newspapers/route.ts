import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Автоматично видаляємо застарілі дублікати газет без емодзі
    try {
      const legacyNames = ["Урядовий Фінансовий Вісник", "Загальний Вісник Черв'яків", "Черв'ячна Жовта Преса"];
      for (const legName of legacyNames) {
        const oldDup = await prisma.newspaper.findFirst({ where: { name: legName } });
        if (oldDup) {
          await (prisma as any).articleReport?.deleteMany?.({ where: { article: { newspaperId: oldDup.id } } }).catch(() => {});
          await prisma.article.deleteMany({ where: { newspaperId: oldDup.id } }).catch(() => {});
          await prisma.newspaper.delete({ where: { id: oldDup.id } }).catch(() => {});
        }
      }

      // 2. Гарантуємо 5 унікальних системних газет
      const SYSTEM_PAPERS = [
        { name: "🏛️ Урядовий Фінансовий Вісник", isOfficial: true, fakeRatio: 0.0 },
        { name: "📰 Загальний Вісник Черв'яків", isOfficial: false, fakeRatio: 0.15 },
        { name: "🍺 Підземний Поголос", isOfficial: false, fakeRatio: 0.45 },
        { name: "🕵️ Тіньовий Інсайдер", isOfficial: false, fakeRatio: 0.65 },
        { name: "🌶️ Черв'ячна Жовта Преса", isOfficial: false, fakeRatio: 0.85 },
      ];

      for (const p of SYSTEM_PAPERS) {
        await (prisma as any).newspaper.upsert({
          where: { name: p.name },
          update: { fakeRatio: p.fakeRatio },
          create: { name: p.name, isOfficial: p.isOfficial, fakeRatio: p.fakeRatio, isClosed: false }
        }).catch(() => {});
      }
    } catch (e) {
      console.error("[Newspapers Cleanup Error]", e);
    }

    const newspapers = await prisma.newspaper.findMany({
      include: {
        articles: {
          where: { isDeleted: false },
          orderBy: { createdAt: 'desc' },
          take: 50
        },
        owner: { select: { username: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    // 🔒 ПРИХОВАНИЙ КОЕФІЦІЄНТ: Видаляємо fakeRatio з відповіді API для забезпечення 100% конфіденційності!
    const sanitized = newspapers.map(np => {
      const { fakeRatio, ...rest } = np as any;
      return rest;
    });

    return NextResponse.json(sanitized);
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

    // Подати скаргу на статтю
    if (action === "REPORT") {
      const article = await prisma.article.findUnique({ where: { id: articleId }, include: { newspaper: true } });
      if (!article || article.isDeleted) return NextResponse.json({ message: "Статтю не знайдено" }, { status: 400 });

      // Перевіряємо чи користувач вже скаржився на цю статтю
      const existingReport = await prisma.articleReport.findFirst({
        where: { articleId, userId }
      });
      if (existingReport) {
        return NextResponse.json({ message: "Ви вже подали скаргу на цю статтю!" }, { status: 400 });
      }

      // Створюємо запис про скаргу та інкрементуємо
      await prisma.articleReport.create({
        data: { articleId, userId }
      });

      const updatedArticle = await prisma.article.update({
        where: { id: articleId },
        data: { reportsCount: { increment: 1 } }
      });

      // 1. Після 3 скарг від РІЗНИХ користувачів — статтю вилучають (isDeleted: true)
      if ((updatedArticle.reportsCount || 0) >= 3) {
        await prisma.article.update({
          where: { id: articleId },
          data: { isDeleted: true }
        });
      }

      // 2. Лише для ПРИВАТНИХ газет: якщо загальна кількість скарг від РІЗНИХ людей > 5 — газету закривають!
      if (!article.newspaper.isOfficial) {
        const uniqueReporters = await (prisma as any).articleReport.findMany({
          where: { articleId: article.id },
          select: { userId: true },
          distinct: ['userId']
        });

        if (uniqueReporters.length >= 5) {
          await prisma.newspaper.update({
            where: { id: article.newspaperId },
            data: { isClosed: true }
          });
        }
      }

      return NextResponse.json({
        message: (updatedArticle.reportsCount || 0) >= 3
          ? "Статтю вилучено з видавництва через численні скарги!"
          : "Дякуємо! Скаргу прийнято регулятором."
      });
    }

    // Сплатити штраф ЦБ за закриту газету (15,000 Dirt)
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
