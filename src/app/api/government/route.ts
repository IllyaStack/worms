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
    const electionHistory = await db.electionHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 10 });
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activePlayersCount = await db.user.count({ where: { lastLoginAt: { gte: sevenDaysAgo } } });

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

    const stateFacilities = await db.stateFacility.findMany({
      include: { assignedWorms: { select: { id: true, name: true, hashRate: true } } },
      orderBy: { createdAt: 'asc' }
    });
    const stateResources = await db.stateResource.findUnique({ where: { id: "singleton" } });

    let foodProduction = 0;
    let gemProduction = 0;
    let toolProduction = 0;
    let medProduction = 0;

    for (const fac of stateFacilities) {
      const facSum = fac.assignedWorms.reduce((sum: number, w: any) => sum + (w.hashRate || 0), 0);
      if (fac.assignedWorms.length > 0) {
        if (fac.type === "FARM") foodProduction += Math.min(fac.outputRate, Math.max(1, Math.round((facSum / 250) * 10) / 10));
        else if (fac.type === "MINE") gemProduction += Math.min(fac.outputRate, Math.max(1, Math.round((facSum / 400) * 10) / 10));
        else if (fac.type === "WORKSHOP") toolProduction += Math.min(fac.outputRate, Math.max(1, Math.round((facSum / 500) * 10) / 10));
        else if (fac.type === "MEDICAL_CENTER") medProduction += Math.min(fac.outputRate, Math.max(1, Math.round((facSum / 600) * 10) / 10));
      }
    }

    const hungryWormsCount = await db.worm.count({ where: { hunger: { lt: 70 } } });
    const woundedWormsCount = await db.worm.count({ where: { hp: { lt: 60 } } });
    const toolUserWormsCount = await db.worm.count({ where: { facilityId: { not: null }, equipmentId: { not: null } } });
    const activeWorkshopCount = stateFacilities.filter((f: any) => f.type === "WORKSHOP" && f.assignedWorms.length > 0).length;

    const foodConsumption = hungryWormsCount;
    const medConsumption = woundedWormsCount;
    const toolConsumption = toolUserWormsCount;
    const gemConsumption = activeWorkshopCount * 10;

    const resourceHistory = await db.resourceHistory.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    const employedWorms = await db.worm.findMany({
      where: { facilityId: { not: null }, ownerId: { not: null } },
      include: { equipment: true }
    });

    const taxRate = (stateBudget?.dirtMiningTax || 2.0) / 100;
    let estimatedTaxRevenue = 0;
    for (const w of employedWorms) {
      const gross = w.hashRate * (1 + (w.equipment?.bonusRate || 0) / 100) * 0.9;
      const wage = gross * (((w as any).wagePercent ?? 20.0) / 100);
      const tax = (gross - wage) * taxRate;
      estimatedTaxRevenue += tax;
    }
    estimatedTaxRevenue = Math.round(estimatedTaxRevenue * 10) / 10;
    const facilityRentOutflow = stateFacilities.length * 50;

    const warehousesCount = stateFacilities.filter((f: any) => f.type === "WAREHOUSE").length;
    const maxStock = 100000 + (warehousesCount * 250000);

    return NextResponse.json({
      government,
      stateBudget: {
        ...stateBudget,
        estimatedTaxRevenue,
        facilityRentOutflow
      },
      candidates,
      activeDecrees: decreesWithVeto,
      allDecreesHistory,
      actionLogs,
      stateProjects,
      stateFacilities,
      isCurrentUserPresident: userId && government?.presidentUserId === userId,
      electionHistory,
      activePlayersCount,
      resourceHistory: resourceHistory.reverse(),
      stateResources: {
        ...stateResources,
        maxStock,
        foodProduction,
        gemProduction,
        toolProduction,
        medProduction,
        foodConsumption,
        gemConsumption,
        toolConsumption,
        medConsumption
      },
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

    const { action, candidateId, decreeId, voteType, actionId, ratingType, budgetType, amount, miningTax, tradeTax, forexTax, emergencyType, projectId, grantUserId, facilityType, facilityName, avatar, doctrine, doctrineTitle, manifesto } = await req.json();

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

    if (action === "REGISTER_CANDIDATE") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.electionPhase !== "REGISTRATION") return NextResponse.json({ message: "Реєстрація наразі закрита" }, { status: 400 });
      if (gov.presidentUserId === userId && (gov.consecutiveTerms || 0) >= 2) {
        return NextResponse.json({ message: "Ви не можете балотуватися більше ніж на 2 терміни поспіль!" }, { status: 400 });
      }
      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < 10000) return NextResponse.json({ message: "Недостатньо коштів для застави (потрібно 10,000 Dirt)" }, { status: 400 });
      const accountAge = (new Date().getTime() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      if (accountAge < 3) return NextResponse.json({ message: "Ваш акаунт повинен існувати мінімум 3 дні" }, { status: 400 });

      const existing = await db.presidentCandidate.findFirst({ where: { userId } });
      if (existing) return NextResponse.json({ message: "Ви вже зареєстровані!" }, { status: 400 });

      await db.$transaction([
        db.user.update({ where: { id: userId }, data: { balance: { decrement: 10000 } } }),
        db.presidentCandidate.create({
          data: {
            userId,
            name: user.username || "Невідомий",
            isAI: false,
            deposit: 10000,
            campaignFund: 0,
            isEliminated: false,
            avatar: avatar || "https://api.dicebear.com/7.x/bottts/svg?seed=player",
            doctrine: doctrine || "POPULIST",
            doctrineTitle: doctrineTitle || "Народна Свобода",
            manifesto: manifesto || "Зробимо Worm-Place великим!"
          }
        })
      ]);
      return NextResponse.json({ message: "✅ Ви успішно зареєструвалися як кандидат у Президенти!" });
    }

    if (action === "DONATE_CAMPAIGN") {
      if (!candidateId || !amount) return NextResponse.json({ message: "Некоректні дані" }, { status: 400 });
      if (amount < 100 || amount > 5000) return NextResponse.json({ message: "Сума пожертви повинна бути від 100 до 5000 Dirt" }, { status: 400 });
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.electionPhase !== "CAMPAIGNING") return NextResponse.json({ message: "Кампанія наразі не проводиться" }, { status: 400 });
      
      const user = await db.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < amount) return NextResponse.json({ message: "Недостатньо коштів" }, { status: 400 });

      await db.$transaction([
        db.user.update({ where: { id: userId }, data: { balance: { decrement: amount } } }),
        db.presidentCandidate.update({ where: { id: candidateId }, data: { campaignFund: { increment: amount } } })
      ]);
      return NextResponse.json({ message: `✅ Ви успішно пожертвували ${amount} Dirt у передвиборчий фонд!` });
    }

    if (action === "ISSUE_DECREE") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Тільки Президент може видавати укази" }, { status: 403 });
      
      const activeDecreesCount = await db.presidentialDecree.count({ where: { expiresAt: { gt: new Date() } } });
      if (activeDecreesCount >= 3) return NextResponse.json({ message: "Досягнуто ліміт активних указів (3)" }, { status: 400 });

      const allowedEffects = ["MINING_TAX", "TRADE_TAX", "FOREX_TAX", "MINING_BOOST", "GARRISON_BUFF", "TRADE_SUBSIDY", "FOOD_SUBSIDY", "CONSTRUCTION_RUSH", "BANK_REGULATION", "WAGE_FLOOR"];
      let effectType = await req.json().then(b => b.effectType).catch(() => null);
      if (!allowedEffects.includes(effectType)) return NextResponse.json({ message: "Недійсний тип указу" }, { status: 400 });

      await db.$transaction([
        db.presidentialDecree.create({
          data: {
            title: "Указ Президента",
            description: "Новий указ",
            effectType,
            effectValue: 0,
            issuedByUserId: userId,
            isActive: true,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          }
        }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);
      return NextResponse.json({ message: "📜 Указ успішно видано!" });
    }

    if (action === "APPOINT_MINISTER") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Тільки Президент може призначати міністрів" }, { status: 403 });
      
      const reqBody = await req.json().catch(() => ({}));
      const ministerRole = reqBody.ministerRole;
      const targetUserId = reqBody.targetUserId;
      if (!ministerRole || !targetUserId) return NextResponse.json({ message: "Некоректні дані" }, { status: 400 });
      
      const targetUser = await db.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) return NextResponse.json({ message: "Гравця не знайдено" }, { status: 404 });

      const updateData: any = { lastPresidentActivity: new Date() };
      if (ministerRole === "finance") updateData.financeMinisterId = targetUserId;
      else if (ministerRole === "defense") updateData.defenseMinisterId = targetUserId;
      else if (ministerRole === "foreign") updateData.foreignMinisterId = targetUserId;
      else return NextResponse.json({ message: "Невідома посада" }, { status: 400 });

      await db.government.update({ where: { id: "singleton" }, data: updateData });
      return NextResponse.json({ message: "👔 Міністра успішно призначено!" });
    }

    if (action === "VETO_BILL") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Тільки Президент може накласти вето" }, { status: 403 });
      
      const reqBody = await req.json().catch(() => ({}));
      if (!reqBody.billId) return NextResponse.json({ message: "Не вказано законопроєкт" }, { status: 400 });
      
      await db.$transaction([
        db.parliamentBill.update({
          where: { id: reqBody.billId },
          data: { presidentVeto: true, status: "VETOED_BY_PRESIDENT" }
        }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);
      return NextResponse.json({ message: "⛔ Вето накладено!" });
    }

    if (action === "RESPOND_PETITION") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Тільки Президент може відповідати на петиції" }, { status: 403 });
      
      const reqBody = await req.json().catch(() => ({}));
      if (!reqBody.petitionId || !reqBody.responseText) return NextResponse.json({ message: "Некоректні дані" }, { status: 400 });

      await db.$transaction([
        db.petition.update({
          where: { id: reqBody.petitionId },
          data: { officialResponse: reqBody.responseText, status: "RESPONDED" }
        }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);
      return NextResponse.json({ message: "📝 Відповідь на петицію опубліковано!" });
    }

    if (action === "ALLOCATE_BUDGET") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Немає прав" }, { status: 403 });
      
      if (!amount || amount <= 0) return NextResponse.json({ message: "Некоректна сума" }, { status: 400 });
      const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
      if (budget.treasury < amount) return NextResponse.json({ message: "Недостатньо коштів" }, { status: 400 });
      
      let updateData: any = { treasury: { decrement: amount } };
      if (budgetType === "military") updateData.militaryBudget = { increment: amount };
      else if (budgetType === "infrastructure") updateData.infrastructureBudget = { increment: amount };
      else if (budgetType === "welfare") updateData.welfareBudget = { increment: amount };
      
      await db.$transaction([
        db.stateBudget.update({ where: { id: "singleton" }, data: updateData }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);
      return NextResponse.json({ message: "💰 Бюджет успішно розподілено!" });
    }

    if (action === "SET_TAX_RATES") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Немає прав" }, { status: 403 });
      
      const mTax = Math.min(12, Math.max(0.5, miningTax || 2));
      const tTax = Math.min(8, Math.max(0.5, tradeTax || 2));
      const fTax = Math.min(8, Math.max(0.5, forexTax || 2));
      
      await db.$transaction([
        db.stateBudget.update({
          where: { id: "singleton" },
          data: { dirtMiningTax: mTax, tradeTax: tTax, forexTax: fTax }
        }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);
      return NextResponse.json({ message: "📊 Податки успішно оновлено!" });
    }

    if (action === "DECLARE_EMERGENCY") {
      const gov = await db.government.findUnique({ where: { id: "singleton" } });
      if (gov.presidentUserId !== userId) return NextResponse.json({ message: "Немає прав" }, { status: 403 });
      
      await db.government.update({ 
        where: { id: "singleton" }, 
        data: { 
          emergencyState: emergencyType,
          lastPresidentActivity: new Date()
        } 
      });
      return NextResponse.json({ message: "🚨 Надзвичайний стан оголошено!" });
    }

    // 🏗️ 5. ГРОМАДЯНСЬКИЙ ВНЕСОК У МЕГА-ПРОЄКТ
    if (action === "FUND_PROJECT") {
      if (!projectId) return NextResponse.json({ message: "Оберіть проєкт" }, { status: 400 });
      const project = await db.stateProject.findUnique({ where: { id: projectId } });
      if (!project || project.isCompleted) return NextResponse.json({ message: "Проєкт не знайдено або вже завершено" }, { status: 400 });

      const user = await db.user.findUnique({ where: { id: userId } });
      const fundAmt = amount || 1000;
      if (!user || user.balance < fundAmt) return NextResponse.json({ message: "Недостатньо власних коштів на балансі!" }, { status: 400 });

      const newFunding = project.currentFunding + fundAmt;
      const isCompleted = newFunding >= project.targetCost;

      await db.$transaction([
        db.user.update({ where: { id: userId }, data: { balance: { decrement: fundAmt } } }),
        db.stateProject.update({
          where: { id: projectId },
          data: { currentFunding: newFunding, isCompleted }
        })
      ]);

      return NextResponse.json({ message: `🏗️ Дякуємо! Ви внесли громадянський спонсорський внесок ${fundAmt.toLocaleString()} Dirt у об'єкт "${project.title}"!` });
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

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const activeUsersCount = await db.user.count({ where: { lastLoginAt: { gte: sevenDaysAgo } } });
      
      const votesCount = await db.impeachmentVote.count();
      const percentage = activeUsersCount > 0 ? (votesCount / activeUsersCount) * 100 : 0;

      if (percentage >= 40.0) {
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

    // 🏗️ 10. БУДІВНИЦТВО ДЕРЖАВНОЇ ІНФРАСТРУКТУРИ З КАЗНИ (Президент/Уряд)
    if (action === "BUILD_FACILITY") {
      const COST = 25000;
      const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
      if (!budget || budget.treasury < COST) {
        return NextResponse.json({ message: `Недостатньо коштів у Державній Казні (потрібно ${COST.toLocaleString()} Dirt)` }, { status: 400 });
      }

      await db.$transaction([
        db.stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: COST } }
        }),
        db.stateFacility.create({
          data: {
            name: facilityName || (facilityType === "FARM" ? "🌾 Нова Біо-Ферма" : facilityType === "MINE" ? "💎 Нова Копальня" : facilityType === "WORKSHOP" ? "🛠️ Нова Майстерня" : "🏥 Новий Медцентр"),
            type: facilityType,
            capacity: 25,
            level: 1,
            outputRate: 150.0
          }
        }),
        db.presidentActionLog.create({
          data: {
            title: `🏗️ Будівництво Державної Споруди: ${facilityName || facilityType}`,
            description: `З Державної Казни виділено 25,000 Dirt на будівництво нової інфраструктури для черв'яків.`,
            actionType: "INFRASTRUCTURE_BUILD",
            amountSpent: COST
          }
        }),
        db.government.update({ where: { id: "singleton" }, data: { lastPresidentActivity: new Date() } })
      ]);

      return NextResponse.json({ message: `🏗️ З Казни виділено 25,000 Dirt! Побудовано новий об'єкт державної інфраструктури!` });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка обробки запиту" }, { status: 400 });
  }
}
