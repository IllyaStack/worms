import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import {
  ensureGovernmentAndElections,
  ensureStateBudget,
  ensureStateProjects,
  checkDecreeVetoStatus
} from "@/lib/presidentEngine";

const db = prisma as any;

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureGovernmentAndElections();
    await ensureStateBudget();
    await ensureStateProjects();

    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const government = await db.government.findUnique({ where: { id: "singleton" } });
    const stateBudget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    const candidates = await db.presidentCandidate.findMany({ orderBy: { votesCount: 'desc' } });
    const activeDecrees = await db.presidentialDecree.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' }
    });
    const allDecreesHistory = await db.presidentialDecree.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    const stateProjects = await db.stateProject.findMany({ orderBy: { createdAt: 'asc' } });

    // Отримуємо лог дій Президента з їхніми рейтингами
    const rawLogs = await db.presidentActionLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { ratings: true }
    });

    const actionLogs = rawLogs.map((log: any) => {
      let myRating = null;
      if (userId) {
        const r = log.ratings.find((r: any) => r.userId === userId);
        if (r) myRating = r.ratingType;
      }
      return {
        id: log.id,
        title: log.title,
        description: log.description,
        actionType: log.actionType,
        amountSpent: log.amountSpent,
        supportVotesCount: log.supportVotesCount,
        condemnVotesCount: log.condemnVotesCount,
        myRating,
        createdAt: log.createdAt
      };
    });

    // Підрахунок даних за Імпічмент
    const totalUsers = await db.user.count();
    const impeachmentVotesCount = await db.impeachmentVote.count();
    const impeachmentPercentage = totalUsers > 0 ? Math.round((impeachmentVotesCount / totalUsers) * 100) : 0;
    let hasVotedImpeachment = false;
    if (userId) {
      const imp = await db.impeachmentVote.findUnique({ where: { userId } });
      if (imp) hasVotedImpeachment = true;
    }

    let myPresidentVote = null;
    if (userId) {
      myPresidentVote = await db.presidentVote.findUnique({ where: { userId } });
    }

    // Для кожного декрету додаємо live-статус ВЕТО
    const totalPlayers = totalUsers || 1;
    const decreesWithVeto = await Promise.all(
      activeDecrees.map(async (d: any) => {
        const vetoInfo = await checkDecreeVetoStatus(d.id);
        const vetoVotesCount = await db.decreeVote.count({ where: { decreeId: d.id, voteType: "VETO" } });
        let myVote = null;
        if (userId) {
          const vote = await db.decreeVote.findUnique({
            where: { userId_decreeId: { userId, decreeId: d.id } }
          });
          if (vote) myVote = vote.voteType;
        }
        return {
          ...d,
          isVetoed: vetoInfo.vetoed,
          vetoPercentage: Math.round(vetoInfo.percentage * 10) / 10,
          vetoVotesCount,
          totalPlayers,
          myVote
        };
      })
    );

    return NextResponse.json({
      government,
      stateBudget,
      candidates,
      activeDecrees: decreesWithVeto,
      allDecreesHistory,
      actionLogs,
      stateProjects,
      impeachment: {
        votesCount: impeachmentVotesCount,
        percentage: impeachmentPercentage,
        totalPlayers,
        hasVotedImpeachment,
        isEligible: (government?.approvalRating || 50) < 30.0
      },
      myPresidentVote
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка завантаження Уряду" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Необхідна авторизація" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, candidateId, decreeId, voteType, actionId, ratingType, budgetType, amount, miningTax, tradeTax, forexTax, emergencyType, projectId, grantUserId } = await req.json();

    // 🗳️ 1. ГОЛОСУВАННЯ НА 24h ВИБОРАХ ПРЕЗИДЕНТА
    if (action === "VOTE_ELECTION") {
      if (!candidateId) return NextResponse.json({ message: "Оберіть кандидата" }, { status: 400 });
      const candidate = await db.presidentCandidate.findUnique({ where: { id: candidateId } });
      if (!candidate) return NextResponse.json({ message: "Кандидата не знайдено" }, { status: 404 });

      const existingVote = await db.presidentVote.findUnique({ where: { userId } });
      if (existingVote) return NextResponse.json({ message: "Ви вже віддали свій голос на цих виборах!" }, { status: 400 });

      await db.$transaction([
        db.presidentVote.create({ data: { userId, candidateId } }),
        db.presidentCandidate.update({ where: { id: candidateId }, data: { votesCount: { increment: 1 } } })
      ]);
      return NextResponse.json({ message: `✅ Ваш голос віддано за кандидата "${candidate.name}"!` });
    }

    // 🗳️ 2. ГОЛОСУВАННЯ ЗА ДЕМОКРАТИЧНЕ ВЕТО (ЗА / ПРОТИ)
    if (action === "VOTE_VETO") {
      if (!decreeId) return NextResponse.json({ message: "Оберіть указ" }, { status: 400 });
      const decree = await db.presidentialDecree.findUnique({ where: { id: decreeId } });
      if (!decree || decree.isVetoed) return NextResponse.json({ message: "Указ скасовано або не знайдено" }, { status: 400 });

      await db.decreeVote.upsert({
        where: { userId_decreeId: { userId, decreeId } },
        update: { voteType },
        create: { userId, decreeId, voteType }
      });

      const vetoResult = await checkDecreeVetoStatus(decreeId);
      return NextResponse.json({
        message: voteType === "VETO" ? "🚫 Ви проголосували ПРОТИ (за Демократичне ВЕТО)!" : "👍 Ви проголосували ЗА підтримку Указу!",
        vetoed: vetoResult.vetoed
      });
    }

    // ⭐ 3. ОЦІНКА КОНКРЕТНОЇ ДІЇ ПРЕЗИДЕНТА (👍 / 👎)
    if (action === "RATE_ACTION") {
      if (!actionId || !ratingType) return NextResponse.json({ message: "Некоректні дані оцінки" }, { status: 400 });

      const actionLog = await db.presidentActionLog.findUnique({ where: { id: actionId } });
      if (!actionLog) return NextResponse.json({ message: "Дію не знайдено" }, { status: 404 });

      const existingRating = await db.actionRating.findUnique({
        where: { userId_actionId: { userId, actionId } }
      });

      if (existingRating) {
        if (existingRating.ratingType === ratingType) {
          return NextResponse.json({ message: "Ви вже віддали таку оцінку цій дії!" }, { status: 400 });
        }
        // Зміна оцінки
        await db.actionRating.update({
          where: { id: existingRating.id },
          data: { ratingType }
        });
        if (ratingType === "SUPPORT") {
          await db.presidentActionLog.update({
            where: { id: actionId },
            data: { supportVotesCount: { increment: 1 }, condemnVotesCount: { decrement: 1 } }
          });
        } else {
          await db.presidentActionLog.update({
            where: { id: actionId },
            data: { supportVotesCount: { decrement: 1 }, condemnVotesCount: { increment: 1 } }
          });
        }
      } else {
        await db.actionRating.create({
          data: { userId, actionId, ratingType }
        });
        if (ratingType === "SUPPORT") {
          await db.presidentActionLog.update({
            where: { id: actionId },
            data: { supportVotesCount: { increment: 1 } }
          });
        } else {
          await db.presidentActionLog.update({
            where: { id: actionId },
            data: { condemnVotesCount: { increment: 1 } }
          });
        }
      }

      return NextResponse.json({ message: "✅ Дякуємо! Вашу оцінку дії уряду враховано." });
    }

    // 💰 4. РОЗПОДІЛ ДЕРЖАВНОГО БЮДЖЕТУ ПРЕЗИДЕНТОМ
    if (action === "ALLOCATE_BUDGET") {
      const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
      if (!budget || budget.treasury < (amount || 5000)) {
        return NextResponse.json({ message: "У Казні Держави недостатньо коштів!" }, { status: 400 });
      }

      const allocateAmt = amount || 5000;
      let fieldToUpdate = "defenseFund";
      let fundName = "Фонд Оборони 🛡️";

      if (budgetType === "MINING") { fieldToUpdate = "miningFund"; fundName = "Фонд Майнінгу ⛏️"; }
      else if (budgetType === "SOCIAL") { fieldToUpdate = "socialFund"; fundName = "Соціальний Фонд 🏥"; }
      else if (budgetType === "RESERVE") { fieldToUpdate = "reserveFund"; fundName = "Національний Резерв 🏦"; }

      await db.stateBudget.update({
        where: { id: "singleton" },
        data: {
          treasury: { decrement: allocateAmt },
          [fieldToUpdate]: { increment: allocateAmt }
        }
      });

      // Логування дії
      await db.presidentActionLog.create({
        data: {
          title: `💰 Виділення ${allocateAmt.toLocaleString()} Dirt у ${fundName}`,
          description: `Президент та Уряд спрямували ${allocateAmt.toLocaleString()} Dirt з Казни на підсилення ${fundName}.`,
          actionType: "BUDGET_ALLOCATION",
          amountSpent: allocateAmt
        }
      });

      return NextResponse.json({ message: `🏛️ Виділено ${allocateAmt.toLocaleString()} Dirt у ${fundName}!` });
    }

    // 🏷️ 5. ЗМІНА ПОДАТКІВ ТА МИТ УРЯДОМ
    if (action === "SET_TAX_RATES") {
      await db.stateBudget.update({
        where: { id: "singleton" },
        data: {
          dirtMiningTax: Math.min(10, Math.max(0, miningTax ?? 2.0)),
          p2pTradeTax: Math.min(8, Math.max(0, tradeTax ?? 1.5)),
          forexTax: Math.min(15, Math.max(0, forexTax ?? 3.0))
        }
      });

      await db.presidentActionLog.create({
        data: {
          title: `🏷️ Оновлення Державних Податків & Мит`,
          description: `Уряд встановив нові ставки: Податок на майнінг ${miningTax}%, Торгове мито ${tradeTax}%, FOREX мито ${forexTax}%.`,
          actionType: "TAX_CHANGE"
        }
      });

      return NextResponse.json({ message: "🏷️ Податкові ставки успішно оновлено!" });
    }

    // 🚨 6. ОГОЛОШЕННЯ НАДЗВИЧАЙНОГО / ВОЄННОГО СТАНУ
    if (action === "DECLARE_EMERGENCY") {
      const endsAt = new Date(Date.now() + 60 * 60 * 1000); // 1 година
      await db.stateBudget.update({
        where: { id: "singleton" },
        data: {
          emergencyState: emergencyType,
          emergencyEndsAt: endsAt
        }
      });

      const titleText = emergencyType === "MARTIAL" ? "🚨 ОГОЛОШЕНО ВОЄННИЙ СТАН У КРАЇНІ!" : "⚠️ ОГОЛОШЕНО НАДЗВИЧАЙНИЙ ЕКОНОМІЧНИЙ СТАН!";
      await db.presidentActionLog.create({
        data: {
          title: titleText,
          description: `Указ Президенства №99: Запроваджено ${emergencyType === "MARTIAL" ? "Воєнний стан для фортифікації Секторів" : "Надзвичайний Економічний Стан для стабілізації банків"} на 60 хвилин.`,
          actionType: "EMERGENCY_DECLARED"
        }
      });

      return NextResponse.json({ message: titleText });
    }

    // 🏗️ 7. ДОФІНАНСУВАННЯ МЕГА-ПРОЄКТУ
    if (action === "FUND_PROJECT") {
      if (!projectId) return NextResponse.json({ message: "Оберіть проєкт" }, { status: 400 });
      const project = await db.stateProject.findUnique({ where: { id: projectId } });
      if (!project || project.isCompleted) return NextResponse.json({ message: "Проєкт не знайдено або вже завершено" }, { status: 400 });

      const fundAmt = amount || 5000;
      const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
      if (!budget || budget.treasury < fundAmt) return NextResponse.json({ message: "Недостатньо коштів у Казні!" }, { status: 400 });

      const newFunding = project.currentFunding + fundAmt;
      const isCompleted = newFunding >= project.targetCost;

      await db.$transaction([
        db.stateBudget.update({ where: { id: "singleton" }, data: { treasury: { decrement: fundAmt } } }),
        db.stateProject.update({
          where: { id: projectId },
          data: { currentFunding: newFunding, isCompleted }
        })
      ]);

      await db.presidentActionLog.create({
        data: {
          title: `🏗️ Фінансування Мега-Проєкту "${project.title}" (+${fundAmt.toLocaleString()} Dirt)`,
          description: `Виділено ${fundAmt.toLocaleString()} Dirt у кошторис об'єкту. Прогрес: ${Math.round((newFunding / project.targetCost) * 100)}%`,
          actionType: "PROJECT_STARTED",
          amountSpent: fundAmt
        }
      });

      return NextResponse.json({ message: `🏗️ Виділено ${fundAmt.toLocaleString()} Dirt на проєкт "${project.title}"!` });
    }

    // ⚖️ 8. ГОЛОСУВАННЯ ЗА ІМПІЧМЕНТ ПРЕЗИДЕНТА
    if (action === "VOTE_IMPEACHMENT") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if ((gov?.approvalRating || 50) >= 35.0) {
        return NextResponse.json({ message: "Імпічмент можливий лише при рейтингу схвалення Президента нижче 35%!" }, { status: 400 });
      }

      const existing = await db.impeachmentVote.findUnique({ where: { userId } });
      if (existing) return NextResponse.json({ message: "Ви вже підтримали народний імпічмент!" }, { status: 400 });

      await db.impeachmentVote.create({ data: { userId } });

      const totalUsers = await db.user.count();
      const votesCount = await db.impeachmentVote.count();
      const percentage = totalUsers > 0 ? (votesCount / totalUsers) * 100 : 0;

      if (percentage >= 50.0) {
        // Усунення Президента
        await db.government.update({
          where: { id: "singleton" },
          data: {
            presidentName: "Тимчасова Виконавча Рада 🏛️",
            approvalRating: 50.0,
            electionEndsAt: new Date()
          }
        });
        await db.impeachmentVote.deleteMany();
        return NextResponse.json({ message: "💥 ІМПІЧМЕНТ УСПІШНИЙ! Президента усунуто з посади більшістю голосів народного референдуму!" });
      }

      return NextResponse.json({ message: `⚖️ Ваш голос за Імпічмент прийнято! Поточний прогрес: ${Math.round(percentage)}%` });
    }

    // 💼 9. ЛОБІЮВАННЯ УКАЗУ ПРЕЗИДЕНТА КОАЛІЦІЄЮ
    if (action === "LOBBY_DECREE") {
      const user = await db.user.findUnique({ where: { id: userId }, include: { coalition: true } });
      if (!user?.coalition) return NextResponse.json({ message: "Ви не перебуваєте в коаліції" }, { status: 400 });
      if (user.coalitionRole !== "LEADER") return NextResponse.json({ message: "Лише лідер коаліції може лобіювати укази уряду" }, { status: 403 });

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

      return NextResponse.json({ message: `💼 Коаліція "${user.coalition.name}" виділила 5,000 Dirt на лобіювання уряду!` });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка обробки запиту" }, { status: 400 });
  }
}
