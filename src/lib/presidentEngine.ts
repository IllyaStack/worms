import { prisma } from "@/lib/prisma";

const db = prisma as any;

export interface PresidentialIdeology {
  code: string;
  title: string;
  avatar: string;
  description: string;
  manifesto: string;
  effectType: string;
  effectValue: number;
}

export const DOCTRINES: Record<string, PresidentialIdeology> = {
  TECHNOCRAT: {
    code: "TECHNOCRAT",
    title: "Технократичний Прогресивізм",
    avatar: "🤖",
    description: "Сприяє технологічному зростанню, підвищує продуктивність черв'яків та інвестує в майнінг.",
    manifesto: "Обіцяю збільшити хешрейт усіх майнерів на +15% та виділити субсидії на обладнання!",
    effectType: "MINING_BOOST",
    effectValue: 1.15
  },
  HAWK: {
    code: "HAWK",
    title: "Військово-Стратегічний Яструб",
    avatar: "🦅",
    description: "Мілітаризація країни, посилення гарнізонів секторів, але введення воєнного податку.",
    manifesto: "Безпека кордонів понад усе! Посилюємо оборону секторів на +25% за рахунок військового збору.",
    effectType: "GARRISON_BUFF",
    effectValue: 1.25
  },
  POPULIST: {
    code: "POPULIST",
    title: "Соціальний Популізм",
    avatar: "📢",
    description: "Перерозподіл статків від манатів до звичайних гравців, субсидування новачків.",
    manifesto: "Справедливість для кожного! Підвищуємо податок на розкіш та виплачуємо щоденну допомогу новачкам.",
    effectType: "BAILOUT_SUBSIDY",
    effectValue: 1.20
  },
  GREEN_ECO: {
    code: "GREEN_ECO",
    title: "Радикальний Зелений Еколог",
    avatar: "🌱",
    description: "Введення екологічних квот на видобуток, обмеження важкого майнінгу для захисту ґрунту.",
    manifesto: "Захистимо ґрунт від надмірного вибурення! Вводимо еко-податок 10% на інтенсивний майнінг.",
    effectType: "ECO_TAX",
    effectValue: 0.90
  },
  LAISSEZ_FAIRE: {
    code: "LAISSEZ_FAIRE",
    title: "Вільноринковий Лібертаріанець",
    avatar: "🗽",
    description: "Повна дерегуляція ринку, скасування податку на розкіш та вільна торгівля валютою.",
    manifesto: "Руки геть від бізнесу! Скасовуємо регуляції, стимулюємо торгівлю на FOREX біржі.",
    effectType: "FOREX_BOOST",
    effectValue: 1.10
  },
  PROTECTIONIST: {
    code: "PROTECTIONIST",
    title: "Національний Протекціоніст",
    avatar: "🛡️",
    description: "Захист внутрішнього ринку, введення мита на експорт до США та ЄС для зміцнення Dirt.",
    manifesto: "Захистимо національну валюту! Вводимо 15% мито на іноземні контракти для підтримки Dirt.",
    effectType: "FOREX_TARIFF",
    effectValue: 0.85
  },
  ANCAP: {
    code: "ANCAP",
    title: "Анархо-Капіталізм",
    avatar: "⚡",
    description: "Скасування обов'язкових банківських резервів RRR та максимальна ринкова волатильність.",
    manifesto: "Абсолютна свобода фінансів! Скасовуємо банківський контроль та стимулюємо P2P-обмін.",
    effectType: "P2P_BOOST",
    effectValue: 1.20
  }
};

const NAMES = [
  "Артур Гірський", "Вольдемар Кротів", "Олена Землерийка", "Богдан Бурильник",
  "Святослав Титан", "Ярослав Кварцовий", "Вікторія Страж", "Микола Монетарист"
];

// Ініціалізація Уряду та Виборчих Кандидатів
export async function ensureGovernmentAndElections() {
  try {
    let gov = await db.government.findUnique({ where: { id: "singleton" } });
    const now = new Date();

    if (!gov) {
      gov = await db.government.create({
        data: {
          id: "singleton",
          presidentName: "Тимчасовий Уряд",
          presidentAvatar: "🏛️",
          doctrine: "TECHNOCRAT",
          doctrineTitle: DOCTRINES.TECHNOCRAT.title,
          manifesto: "Первинна організація держави",
          approvalRating: 50.0,
          electionPhase: "REGISTRATION",
          electionEndsAt: new Date(now.getTime() + 12 * 60 * 60 * 1000),
          presidentIsAI: true
        }
      });
    }

    await ensureStateBudget();
    await ensureStateProjects();
    await ensureStateInfrastructureAndResources();

    if (gov.electionEndsAt && gov.electionEndsAt < now) {
      await processPhaseTransition(gov, now);
      gov = await db.government.findUnique({ where: { id: "singleton" } });
    } else if (gov.electionPhase === "REGISTRATION") {
      const candidatesCount = await db.presidentCandidate.count({ where: { isEliminated: false } });
      if (candidatesCount < 4) {
        await generateCandidates();
      }
    }

    await calculateApprovalRating(gov);
    await processImpeachment(gov);
    await processParliamentSeats();
    await processParliamentBills();
    await processPetitions();
    await applyDecreeEffects();
    
    await tickPresidentAutonomousActions(gov);

    const activeDecreesCount = await db.presidentialDecree.count({
      where: { expiresAt: { gt: now }, isVetoed: false, isActive: true }
    });

    if (activeDecreesCount === 0 && gov.electionPhase === "GOVERNING") {
      await generatePresidentialDecree(gov);
    }
  } catch (e) {
    console.error("[PresidentEngine Error]", e);
  }
}

async function processPhaseTransition(gov: any, now: Date) {
  switch (gov.electionPhase) {
    case "REGISTRATION":
      await generateCandidates();
      await db.government.update({
        where: { id: "singleton" },
        data: {
          electionPhase: "CAMPAIGNING",
          electionEndsAt: new Date(now.getTime() + 24 * 3600 * 1000)
        }
      });
      break;
    case "CAMPAIGNING":
      await db.government.update({
        where: { id: "singleton" },
        data: {
          electionPhase: "VOTING",
          electionEndsAt: new Date(now.getTime() + 24 * 3600 * 1000)
        }
      });
      break;
    case "VOTING":
    case "RUNOFF":
      await processElectionResults(gov);
      break;
    case "GOVERNING":
    default:
      await db.government.update({
        where: { id: "singleton" },
        data: {
          electionPhase: "REGISTRATION",
          electionEndsAt: new Date(now.getTime() + 12 * 3600 * 1000)
        }
      });
      await db.presidentCandidate.deleteMany();
      break;
  }
}

export async function processElectionResults(gov: any) {
  const now = new Date();
  const activeUsersCount = await db.user.count({
    where: { lastLoginAt: { gt: new Date(now.getTime() - 7 * 24 * 3600 * 1000) } }
  });

  const candidates = await db.presidentCandidate.findMany({
    where: { isEliminated: false },
    orderBy: { votesCount: 'desc' }
  });

  if (candidates.length === 0) {
    await db.government.update({
      where: { id: "singleton" },
      data: {
        electionPhase: "REGISTRATION",
        electionEndsAt: new Date(now.getTime() + 12 * 3600 * 1000)
      }
    });
    return;
  }

  const totalVotes = candidates.reduce((sum: number, c: any) => sum + (c.votesCount || 0), 0);
  const turnout = activeUsersCount > 0 ? totalVotes / activeUsersCount : 0;

  let topCandidate = candidates[0];
  let secondCandidate = candidates.length > 1 ? candidates[1] : null;

  if (gov.electionPhase === "VOTING") {
    if (turnout >= 0.3 || activeUsersCount === 0) {
      if (topCandidate && (topCandidate.votesCount > totalVotes / 2 || !secondCandidate)) {
        await installPresident(topCandidate, candidates, totalVotes, gov.electionPhase, turnout, gov);
      } else if (topCandidate && secondCandidate) {
        // RUNOFF
        await db.government.update({
          where: { id: "singleton" },
          data: {
            electionPhase: "RUNOFF",
            electionEndsAt: new Date(now.getTime() + 12 * 3600 * 1000)
          }
        });
        
        await db.presidentCandidate.updateMany({
          where: { id: { notIn: [topCandidate.id, secondCandidate.id] } },
          data: { isEliminated: true }
        });
        
        await db.presidentCandidate.updateMany({
          where: { id: { in: [topCandidate.id, secondCandidate.id] } },
          data: { votesCount: 0 } // reset votes
        });
        await db.presidentVote.deleteMany();
      } else {
        await installPresident(topCandidate, candidates, totalVotes, gov.electionPhase, turnout, gov);
      }
    } else {
      // low turnout, AI or top candidate wins automatically
      await installPresident(topCandidate, candidates, totalVotes, gov.electionPhase, turnout, gov);
    }
  } else if (gov.electionPhase === "RUNOFF") {
     await installPresident(topCandidate, candidates, totalVotes, gov.electionPhase, turnout, gov);
  }
}

async function installPresident(winner: any, allCandidates: any[], totalVotes: number, phase: string, turnout: number, gov: any) {
  const now = new Date();
  const doc = DOCTRINES[winner.doctrine] || DOCTRINES.TECHNOCRAT;
  
  await db.government.update({
    where: { id: "singleton" },
    data: {
      presidentName: winner.name,
      presidentAvatar: winner.avatar,
      doctrine: winner.doctrine,
      doctrineTitle: doc.title,
      manifesto: doc.manifesto,
      approvalRating: 50.0,
      electionPhase: "GOVERNING",
      electionEndsAt: new Date(now.getTime() + 72 * 3600 * 1000),
      presidentIsAI: winner.isAI || (winner.userId === null),
      presidentUserId: winner.userId || null,
      lastPresidentActivity: now
    }
  });

  let totalCampaignFund = 0;
  let confiscatedDeposits = 0;
  for (const c of allCandidates) {
    totalCampaignFund += (c.campaignFund || 0);
    if (!c.isAI && c.userId) {
      if (totalVotes > 0 && (c.votesCount / totalVotes) >= 0.1) {
        await db.user.update({
          where: { id: c.userId },
          data: { dirtBalance: { increment: 10000 } }
        });
      } else {
        confiscatedDeposits += 10000;
      }
    }
  }

  if (totalCampaignFund > 0 || confiscatedDeposits > 0) {
    await db.stateBudget.update({
      where: { id: "singleton" },
      data: { treasury: { increment: totalCampaignFund + confiscatedDeposits } }
    });
  }

  await db.electionHistory.create({
    data: {
      winnerName: winner.name,
      winnerUserId: winner.userId || null,
      winnerIsAI: winner.isAI || (winner.userId === null),
      winnerDoctrine: winner.doctrine,
      votesReceived: winner.votesCount || 0,
      totalVoters: totalVotes,
      turnoutPercent: turnout || 0.0,
      wasRunoff: phase === "RUNOFF",
      termNumber: (gov.termNumber || 0) + 1,
      candidatesJson: JSON.stringify(allCandidates.map((c: any) => ({ name: c.name, votes: c.votesCount, isAI: c.isAI })))
    }
  });

  await db.presidentVote.deleteMany();
  await generatePresidentialDecree({
    presidentName: winner.name,
    doctrine: winner.doctrine
  });
}

export async function generateCandidates() {
  const allCandidates = await db.presidentCandidate.findMany({ where: { isEliminated: false } });
  const players = allCandidates.filter((c: any) => !c.isAI);
  const ais = allCandidates.filter((c: any) => c.isAI);

  const neededAIs = Math.max(0, 4 - players.length - ais.length);
  if (neededAIs > 0) {
    const keys = Object.keys(DOCTRINES);
    const shuffledKeys = keys.sort(() => 0.5 - Math.random());
    
    for (let i = 0; i < neededAIs; i++) {
      const doc = DOCTRINES[shuffledKeys[i % keys.length]];
      const randomName = `${NAMES[Math.floor(Math.random() * NAMES.length)]} #${Math.floor(Math.random() * 90 + 10)}`;

      await db.presidentCandidate.create({
        data: {
          name: randomName,
          avatar: doc.avatar,
          doctrine: doc.code,
          doctrineTitle: doc.title,
          manifesto: doc.manifesto,
          votesCount: 0,
          isAI: true,
          isEliminated: false,
          campaignFund: 0
        }
      });
    }
  }
}

export async function tickPresidentAutonomousActions(gov: any) {
  try {
    const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    if (!budget) return;

    const now = Date.now();
    let isInactivePlayer = false;
    
    if (!gov.presidentIsAI && gov.lastPresidentActivity) {
      const hoursSinceActive = (now - new Date(gov.lastPresidentActivity).getTime()) / 3600000;
      if (hoursSinceActive > 24) {
        await processAutoImpeachment(gov);
        return;
      } else if (hoursSinceActive > 6) {
        isInactivePlayer = true;
      }
    }

    if (!gov.presidentIsAI && !isInactivePlayer) {
      return;
    }

    const titlePrefix = isInactivePlayer ? "[АВТОПІЛОТ] " : "";

    const lastAction = await db.presidentActionLog.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    const FIFTEEN_MIN = 15 * 60 * 1000;
    const shouldTakeAction = !lastAction || (now - new Date(lastAction.createdAt).getTime()) > FIFTEEN_MIN;

    if (shouldTakeAction && budget.treasury >= 10000) {
      const docCode = gov.doctrine || "TECHNOCRAT";
      const ALLOC_AMT = 10000;

      if (docCode === "TECHNOCRAT") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: ALLOC_AMT }, miningFund: { increment: ALLOC_AMT }, dirtMiningTax: 1.0 }
        });
        await logAction(`${titlePrefix}ШІ-Президент (${gov.presidentName}): Інвестиція 10,000 Dirt у розбудову шахт`, `Президент-Технократ спрямував 10,000 Dirt у Фонд Майнінгу.`, "BUDGET_ALLOCATION", ALLOC_AMT);
      } else if (docCode === "HAWK") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: ALLOC_AMT }, defenseFund: { increment: ALLOC_AMT }, dirtMiningTax: 4.0 }
        });
        await logAction(`${titlePrefix}ШІ-Президент (${gov.presidentName}): Підсилення Фонду Оборони на 10,000 Dirt`, `Президент-Яструб ввів 4.0% військовий збір.`, "BUDGET_ALLOCATION", ALLOC_AMT);
      } else if (docCode === "POPULIST") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: ALLOC_AMT }, socialFund: { increment: ALLOC_AMT } }
        });
        await logAction(`${titlePrefix}ШІ-Президент (${gov.presidentName}): Соціальна виплата 10,000 Dirt`, `Президент-Популіст спрямував кошти на допомогу.`, "BUDGET_ALLOCATION", ALLOC_AMT);
      } else if (docCode === "LAISSEZ_FAIRE") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { p2pTradeTax: 0.5, forexTax: 1.0 }
        });
        await logAction(`${titlePrefix}ШІ-Президент (${gov.presidentName}): Ліквідація ринкових мит`, `Скасовано регуляторні бар'єри.`, "TAX_CHANGE", 0);
      } else {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { treasury: { decrement: ALLOC_AMT }, reserveFund: { increment: ALLOC_AMT } }
        });
        await logAction(`${titlePrefix}ШІ-Президент (${gov.presidentName}): Зміцнення Резерву`, `Виділено 10,000 Dirt у резерв.`, "BUDGET_ALLOCATION", ALLOC_AMT);
      }
    }

    await autonomousBuildingCheck(budget, titlePrefix);
  } catch (e) {
    console.error("[AutonomousPresident Error]", e);
  }
}

async function logAction(title: string, desc: string, type: string, amount: number) {
  await db.presidentActionLog.create({
    data: { title, description: desc, actionType: type, amountSpent: amount }
  });
}

async function autonomousBuildingCheck(currStateBudget: any, titlePrefix: string) {
    const resources = await db.stateResource.findUnique({ where: { id: "singleton" } });
    const COST = 25000;
    const SAFETY_BUFFER = 10000;

    // Оцінюємо прибутковість для можливого закриття збиткових підприємств
    const allFacilities = await db.stateFacility.findMany({ include: { assignedWorms: { include: { equipment: true } } } });
    const taxRate = (currStateBudget?.dirtMiningTax || 2.0) / 100;
    let estimatedTaxRevenue = 0;
    for (const fac of allFacilities) {
      for (const w of fac.assignedWorms as any[]) {
        const gross = w.hashRate * (1 + (w.equipment?.bonusRate || 0) / 100) * 0.9;
        const wage = gross * ((w.wagePercent ?? 20.0) / 100);
        const tax = (gross - wage) * taxRate;
        estimatedTaxRevenue += tax;
      }
    }
    const facilityRentOutflow = allFacilities.length * 50;
    
    const sortedByEmployed = [...allFacilities].sort((a, b) => a.assignedWorms.length - b.assignedWorms.length);
    // Виключаємо склади з логіки видалення пустих споруд (вони пасивні)
    const emptyFacilities = sortedByEmployed.filter(f => f.assignedWorms.length === 0 && f.type !== "WAREHOUSE");

    // БЕЗУМОВНО очищуємо до 30 порожніх споруд за тік, щоб розгрібти спам!
    if (emptyFacilities.length > 0) {
      const toDelete = emptyFacilities.slice(0, 30);
      for (const f of toDelete) {
        await db.stateFacility.delete({ where: { id: f.id } });
      }
      await logAction(`${titlePrefix}📉 Автономна Оптимізація: Закрито ${toDelete.length} пустих споруд`, `Для оптимізації інфраструктури ліквідовано зайві пусті об'єкти.`, "CLOSE_FACILITY", 0);
      return;
    }

    if (currStateBudget.treasury < 10000 && allFacilities.length > 0) {
      // Якщо немає пустих, але критичний дефіцит - закриваємо найгіршу
      const worstFacility = sortedByEmployed[0];
      if (worstFacility.assignedWorms.length > 0) {
        await db.worm.updateMany({ where: { facilityId: worstFacility.id }, data: { facilityId: null } });
      }
      await db.stateFacility.delete({ where: { id: worstFacility.id } });
      await logAction(`${titlePrefix}📉 Екстрена Оптимізація: Закрито ${worstFacility.name}`, `Для скорочення бюджетного дефіциту звільнено робітників і закрито об'єкт.`, "CLOSE_FACILITY", 0);
      return;
    }

    if (currStateBudget && resources && currStateBudget.treasury >= (COST + SAFETY_BUFFER)) {
      let neededType = null;
      let reasonName = "";
      let buildReasonDesc = "";

      if (resources.foodStock < 500) { neededType = "FARM"; reasonName = "🌾 Біо-Ферма"; buildReasonDesc = "дефіцит харчування"; }
      else if (resources.medStock < 100) { neededType = "MEDICAL_CENTER"; reasonName = "🏥 Медцентр"; buildReasonDesc = "дефіцит медикаментів"; }
      else if (resources.toolStock < 150) { neededType = "WORKSHOP"; reasonName = "🛠️ Майстерня"; buildReasonDesc = "дефіцит інструментів"; }
      else if (resources.gemStock < 300) { neededType = "MINE"; reasonName = "💎 Копальня"; buildReasonDesc = "дефіцит коштовностей"; }

      if (!neededType) {
        const warehousesCount = allFacilities.filter((f: any) => f.type === "WAREHOUSE").length;
        const MAX_STOCK = 100000 + (warehousesCount * 250000);
        const isFoodFull = resources.foodStock >= MAX_STOCK * 0.9;
        const isGemFull = resources.gemStock >= MAX_STOCK * 0.9;
        const isToolFull = resources.toolStock >= MAX_STOCK * 0.9;
        const isMedFull = resources.medStock >= MAX_STOCK * 0.9;

        if (isFoodFull || isGemFull || isToolFull || isMedFull) {
            neededType = "WAREHOUSE";
            reasonName = "📦 Державний Склад";
            buildReasonDesc = "переповнення запасів ресурсів";
        }
      }

      if (!neededType) {
        const nonWarehouseFacilities = allFacilities.filter((f: any) => f.type !== "WAREHOUSE");
        const totalCapacity = nonWarehouseFacilities.reduce((sum: number, f: any) => sum + (f.capacity || 25), 0);
        const totalEmployed = nonWarehouseFacilities.reduce((sum: number, f: any) => sum + f.assignedWorms.length, 0);
        const isCapacityFull = totalCapacity === 0 || (totalEmployed / totalCapacity) >= 0.80;

        if (isCapacityFull) {
          const counts = {
            FARM: allFacilities.filter((f: any) => f.type === "FARM").length,
            MEDICAL_CENTER: allFacilities.filter((f: any) => f.type === "MEDICAL_CENTER").length,
            WORKSHOP: allFacilities.filter((f: any) => f.type === "WORKSHOP").length,
            MINE: allFacilities.filter((f: any) => f.type === "MINE").length,
          };
          const minType = Object.entries(counts).sort((a,b) => a[1] - b[1])[0][0];

          if (minType === "FARM") { neededType = "FARM"; reasonName = "🌾 Біо-Ферма"; }
          else if (minType === "MEDICAL_CENTER") { neededType = "MEDICAL_CENTER"; reasonName = "🏥 Медцентр"; }
          else if (minType === "WORKSHOP") { neededType = "WORKSHOP"; reasonName = "🛠️ Майстерня"; }
          else { neededType = "MINE"; reasonName = "💎 Копальня"; }

          buildReasonDesc = `розширення ринку праці (баланс інфраструктури)`;
        }
      }

      if (neededType) {
        const currentCount = await db.stateFacility.count({ where: { type: neededType } });
        await db.stateBudget.update({ where: { id: "singleton" }, data: { treasury: { decrement: COST } } });
        await db.stateFacility.create({ data: { name: `${reasonName} №${currentCount + 1}`, type: neededType, capacity: 25, level: 1, outputRate: 150.0 } });
        await logAction(`${titlePrefix}🏗️ Автономне Будівництво: ${reasonName}`, `Виділено 25,000 Dirt з Казни. Причина: ${buildReasonDesc}`, "INFRASTRUCTURE_BUILD", COST);
      }
    }
}

export async function calculateApprovalRating(gov: any) {
  const now = new Date();
  if (gov.lastApprovalUpdate && (now.getTime() - new Date(gov.lastApprovalUpdate).getTime()) < 5 * 60 * 1000) {
    return;
  }

  const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
  let economicFactor = 0;
  let taxFactor = 0;
  if (budget) {
    if (budget.treasury > 100000) economicFactor = 15;
    else if (budget.treasury > 50000) economicFactor = 5;
    else if (budget.treasury < 10000) economicFactor = -15;

    if (budget.dirtMiningTax > 10) taxFactor = -10;
    else if (budget.dirtMiningTax > 5) taxFactor = -5;
  }

  const facilitiesCount = await db.stateFacility.count();
  let infraFactor = facilitiesCount >= 10 ? 10 : (facilitiesCount === 0 ? -10 : 0);

  const totalRatings = await db.presidentActionLog.aggregate({
    _sum: { supportVotesCount: true, condemnVotesCount: true }
  });
  const sup = totalRatings._sum.supportVotesCount || 0;
  const con = totalRatings._sum.condemnVotesCount || 0;
  let civilFactor = 0;
  if (sup + con > 0) {
    const supPct = sup / (sup + con);
    civilFactor = supPct >= 0.7 ? 15 : (supPct <= 0.3 ? -15 : 0);
  }

  let newRating = 50 + economicFactor + taxFactor + infraFactor + civilFactor + 5;
  newRating = Math.max(5, Math.min(95, newRating));

  const currentRating = gov.approvalRating || 50;
  if (newRating > currentRating + 3) newRating = currentRating + 3;
  if (newRating < currentRating - 3) newRating = currentRating - 3;

  await db.government.update({
    where: { id: "singleton" },
    data: { 
      approvalRating: newRating,
      lastApprovalUpdate: now
    }
  });
}

export async function processImpeachment(gov: any) {
  if (!gov.impeachmentActive) return;
  const now = new Date();
  if (gov.impeachmentEndsAt && gov.impeachmentEndsAt < now) {
    const activeUsersCount = await db.user.count({
      where: { lastLoginAt: { gt: new Date(now.getTime() - 7 * 24 * 3600 * 1000) } }
    });
    const forVotes = await db.impeachmentVote.count({ where: { vote: "FOR" } });
    
    if (activeUsersCount > 0 && (forVotes / activeUsersCount) >= 0.4) {
      await processAutoImpeachment(gov);
    } else {
      await db.government.update({
        where: { id: "singleton" },
        data: { impeachmentActive: false }
      });
      await logAction("✅ ІМПІЧМЕНТ ПРОВАЛЕНО", "Народу не вистачило голосів для усунення Президента.", "POLICY_CHANGE", 0);
    }
    await db.impeachmentVote.deleteMany();
  }
}

async function processAutoImpeachment(gov: any) {
  const now = new Date();
  await db.government.update({
    where: { id: "singleton" },
    data: {
      presidentName: "Тимчасовий Уряд",
      presidentAvatar: "🏛️",
      presidentIsAI: true,
      presidentUserId: null,
      electionPhase: "REGISTRATION",
      electionEndsAt: new Date(now.getTime() + 48 * 3600 * 1000)
    }
  });

  if (gov.presidentUserId) {
    await db.user.update({
      where: { id: gov.presidentUserId },
      data: { isBannedFromElections: true }
    });
  }

  await logAction("🚨 АВТОІМПІЧМЕНТ ПРЕЗИДЕНТА", "Президент був усунений з посади! Оголошено дострокові вибори.", "POLICY_CHANGE", 0);
}

export async function processParliamentSeats() {
  const coalitions = await db.coalition.findMany();
  await db.parliamentSeat.deleteMany();
  
  let largestCoalitionId = null;
  let maxMembers = 0;

  for (const c of coalitions) {
    const memCount = await db.user.count({ where: { coalitionId: c.id } });
    let seats = 0;
    if (memCount >= 31) seats = 4;
    else if (memCount >= 16) seats = 3;
    else if (memCount >= 6) seats = 2;
    else if (memCount >= 1) seats = 1;

    if (seats > 0) {
      await db.parliamentSeat.create({
        data: {
          coalitionId: c.id,
          coalitionName: c.name,
          seatsCount: seats,
          isSpeaker: false
        }
      });
      if (memCount > maxMembers) {
        maxMembers = memCount;
        largestCoalitionId = c.id;
      }
    }
  }

  if (largestCoalitionId) {
    await db.parliamentSeat.updateMany({
      where: { coalitionId: largestCoalitionId },
      data: { isSpeaker: true }
    });
  }
}

export async function processParliamentBills() {
  const now = new Date();
  const expiredBills = await db.parliamentBill.findMany({
    where: { status: "VOTING", expiresAt: { lt: now } }
  });

  for (const bill of expiredBills) {
    let status = bill.votesFor > bill.votesAgainst ? "APPROVED" : "REJECTED";
    
    if (bill.isVetoed) {
      const totalVotes = bill.votesFor + bill.votesAgainst;
      if (totalVotes > 0 && bill.votesFor / totalVotes >= 0.66) {
        status = "APPROVED";
      } else {
        status = "REJECTED";
      }
    }

    await db.parliamentBill.update({
      where: { id: bill.id },
      data: { status }
    });

    if (status === "APPROVED") {
      if (bill.effectType === "TAX_CHANGE") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { dirtMiningTax: bill.effectValue }
        });
      }
    }
  }
}

export async function processPetitions() {
  const now = new Date();
  const petitions = await db.petition.findMany({
    where: { status: "ACTIVE" }
  });

  for (const p of petitions) {
    const sigCount = await db.petitionSignature.count({ where: { petitionId: p.id } });
    if (sigCount >= p.signaturesNeeded) {
      await db.petition.update({
        where: { id: p.id },
        data: { status: "DELIVERED", deliveredAt: now }
      });
    } else if (p.expiresAt < now) {
      await db.petition.update({
        where: { id: p.id },
        data: { status: "REJECTED" }
      });
    }
  }

  const delivered = await db.petition.findMany({
    where: { status: "DELIVERED" }
  });

  for (const p of delivered) {
    if (p.deliveredAt) {
      const hoursSince = (now.getTime() - new Date(p.deliveredAt).getTime()) / 3600000;
      if (hoursSince > 12 && !p.presidentResponded) {
        const gov = await db.government.findUnique({ where: { id: "singleton" } });
        if (gov) {
          await db.government.update({
            where: { id: "singleton" },
            data: { approvalRating: Math.max(5, gov.approvalRating - 5) }
          });
        }
        await db.petition.update({
          where: { id: p.id },
          data: { status: "IGNORED" }
        });
      }
    }
  }
}

export async function applyDecreeEffects() {
  const now = new Date();
  await db.presidentialDecree.updateMany({
    where: { isActive: true, expiresAt: { lt: now } },
    data: { isActive: false }
  });

  const decrees = await db.presidentialDecree.findMany({
    where: { isActive: true, isVetoed: false }
  });

  for (const d of decrees) {
    if (!d.effectsApplied) {
      if (d.effectType === "MINING_TAX") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { dirtMiningTax: d.effectValue }
        });
      }
      await db.presidentialDecree.update({
        where: { id: d.id },
        data: { effectsApplied: true }
      });
    }
  }
}

export async function checkDecreeVetoStatus(decreeId: string) {
  const parliamentSeats = await db.parliamentSeat.aggregate({
    _sum: { seatCount: true }
  });
  const totalSeats = parliamentSeats._sum.seatCount || 0;
  
  let vetoPercentage = 0;
  
  if (totalSeats > 0) {
    const userVotes = await db.decreeVote.findMany({ where: { decreeId, voteType: "VETO" }, include: { user: true } });
    let vetoSeats = 0;
    const votedCoalitions = new Set();
    for(const v of userVotes) {
       if (v.user?.coalitionId && !votedCoalitions.has(v.user.coalitionId)) {
          votedCoalitions.add(v.user.coalitionId);
          const seat = await db.parliamentSeat.findFirst({ where: { coalitionId: v.user.coalitionId }});
          if (seat) vetoSeats += seat.seatsCount;
       }
    }
    vetoPercentage = (vetoSeats / totalSeats) * 100;
  } else {
    const now = new Date();
    const activeUsersCount = await db.user.count({
      where: { lastLoginAt: { gt: new Date(now.getTime() - 7 * 24 * 3600 * 1000) } }
    });
    const vetoVotes = await db.decreeVote.count({ where: { decreeId, voteType: "VETO" } });
    vetoPercentage = activeUsersCount > 0 ? (vetoVotes / activeUsersCount) * 100 : 0;
  }

  const threshold = totalSeats > 0 ? 60.0 : 40.0;

  if (vetoPercentage >= threshold) {
    const decree = await db.presidentialDecree.findUnique({ where: { id: decreeId } });
    if (decree && !decree.isVetoed) {
      if (decree.effectType === "MINING_TAX") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { dirtMiningTax: 2.0 }
        });
        await logAction(`🛑 ВЕТО: Податок скасовано!`, `Указ про податок ${decree.effectValue}% ветовано. Повернуто до 2.0%!`, "POLICY_CHANGE", 0);
      }
      await db.presidentialDecree.update({
        where: { id: decreeId },
        data: { isVetoed: true, isActive: false }
      });
    }
    return { vetoed: true, percentage: vetoPercentage };
  }
  return { vetoed: false, percentage: vetoPercentage };
}

async function generatePresidentialDecree(gov: any) {
  const doc = DOCTRINES[gov.doctrine] || DOCTRINES.TECHNOCRAT;
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);

  const decreeTitles: Record<string, { title: string; desc: string }> = {
    TECHNOCRAT: { title: "📜 Указ №101: Технократична Інноваційна Субсидія", desc: "Підвищує хешрейт усіх бійців на +15% за рахунок державної субсидії на обладнання." },
    HAWK: { title: "📜 Указ №102: Закон про Оборонний Щит Держави", desc: "Посилює залогу гарнізонів секторів на +25%, але вводить 5% збір з майнінгу." },
    POPULIST: { title: "📜 Указ №103: Програма Соціальної Підтримки", desc: "Виділяє субсидії з Bailout-фонду для компенсації збитків новачків." },
    GREEN_ECO: { title: "📜 Указ №104: Вуглецевий Еко-Тариф на Майнінг", desc: "Вводить 10% еко-податок на інтенсивне вибурювання ґрунту для відновлення екології." },
    LAISSEZ_FAIRE: { title: "📜 Указ №105: Дерегуляція Валютного Ринку FOREX", desc: "Знімає комісії та стимулює обсяги торгівлі USD та EUR на біржі." },
    PROTECTIONIST: { title: "📜 Указ №106: Мито на Експорт Валюти до США та ЄС", desc: "Вводить 15% мито на міжнародні контракти для зміцнення курсу Dirt." },
    ANCAP: { title: "📜 Указ №107: Анархо-Капіталістичний Акт Свободи", desc: "Скасовує обов'язкові нормативи RRR для банків та стимулює P2P-обмін." }
  };

  const info = decreeTitles[gov.doctrine] || { title: `📜 Указ Президента ${gov.presidentName}`, desc: doc.manifesto };

  await db.presidentialDecree.create({
    data: {
      title: info.title,
      description: info.desc,
      doctrine: gov.doctrine,
      effectType: doc.effectType,
      effectValue: doc.effectValue,
      expiresAt,
      isActive: true,
      effectsApplied: false
    }
  });
}

export async function ensureStateBudget() {
  await db.stateBudget.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      treasury: 100000,
      defenseFund: 25000,
      miningFund: 25000,
      socialFund: 25000,
      reserveFund: 25000,
      dirtMiningTax: 2.0,
      p2pTradeTax: 1.5,
      forexTax: 3.0
    }
  });
}

export async function ensureStateProjects() {
  const count = await db.stateProject.count();
  if (count === 0) {
    await db.stateProject.createMany({
      data: [
        {
          title: "⚡ Підземна Квантова Турбіна",
          description: "Будівництво потужної енерготурбіни, яка збільшить майнінг Dirt на +10% для всіх гравців країни.",
          targetCost: 100000,
          currentFunding: 15000,
          effectType: "MINING_BOOST",
          effectValue: 1.10
        },
        {
          title: "🛡️ Великий Бастіон Оборони",
          description: "Зведення єдиної системи оборони для підсилення фортець усіх Секторів на +20% HP.",
          targetCost: 150000,
          currentFunding: 30000,
          effectType: "FORTRESS_BOOST",
          effectValue: 1.20
        },
        {
          title: "🏦 Страховий Гарантійний Резерв",
          description: "Створення страхового баферу Держави для покриття виплат вкладникам банків при дефолтах.",
          targetCost: 200000,
          currentFunding: 50000,
          effectType: "INSURANCE_BOOST",
          effectValue: 1.15
        }
      ]
    });
  }
}

export async function ensureStateInfrastructureAndResources() {
  try {
    await db.stateResource.upsert({
      where: { id: "singleton" },
      update: {},
      create: {
        id: "singleton",
        foodStock: 2000.0,
        gemStock: 1000.0,
        toolStock: 500.0,
        medStock: 400.0,
        foodPrice: 10.0,
        gemPrice: 25.0,
        toolPrice: 30.0,
        medPrice: 15.0
      }
    });

    const facilityCount = await db.stateFacility.count();
    if (facilityCount === 0) {
      await db.stateFacility.createMany({
        data: [
          { name: "🌾 Державна Біо-Ферма №1", type: "FARM", capacity: 25, level: 1, outputRate: 150.0 },
          { name: "💎 Державна Копальня №1", type: "MINE", capacity: 25, level: 1, outputRate: 120.0 },
          { name: "🛠️ Державна Інструментарня №1", type: "WORKSHOP", capacity: 20, level: 1, outputRate: 80.0 },
          { name: "🏥 Центральний Медцентр №1", type: "MEDICAL_CENTER", capacity: 20, level: 1, outputRate: 60.0 }
        ]
      });
    }
  } catch (e) {
    console.error("[EnsureInfrastructure Error]", e);
  }
}
