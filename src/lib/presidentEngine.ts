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
      const initialEndsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 години
      gov = await db.government.create({
        data: {
          id: "singleton",
          presidentName: "Президент Вольдемар Кротів",
          presidentAvatar: "🎩",
          doctrine: "TECHNOCRAT",
          doctrineTitle: DOCTRINES.TECHNOCRAT.title,
          manifesto: DOCTRINES.TECHNOCRAT.manifesto,
          approvalRating: 68.0,
          electionEndsAt: initialEndsAt
        }
      });
    }

    await ensureStateBudget();
    await ensureStateProjects();
    await ensureStateInfrastructureAndResources();
    await tickPresidentAutonomousActions(gov);

    // Якщо термін 24-годинної каденції/виборів вичерпано — підбиваємо підсумки виборів!
    if (gov.electionEndsAt < now) {
      await processElectionResults(gov);
    }

    // Перевіряємо наявність активних кандидатів на виборах
    const candidatesCount = await db.presidentCandidate.count();
    if (candidatesCount < 4) {
      await generateCandidates();
    }

    // Перевіряємо наявність активних Президентських Указів
    const activeDecreesCount = await db.presidentialDecree.count({
      where: { expiresAt: { gt: now }, isVetoed: false }
    });

    if (activeDecreesCount === 0) {
      await generatePresidentialDecree(gov);
    }
  } catch (e) {
    console.error("[PresidentEngine Error]", e);
  }
}

// Генерація 4 унікальних AI-кандидатів
async function generateCandidates() {
  await db.presidentCandidate.deleteMany();

  const keys = Object.keys(DOCTRINES);
  const shuffledKeys = keys.sort(() => 0.5 - Math.random());
  const selectedKeys = shuffledKeys.slice(0, 4);

  for (let i = 0; i < 4; i++) {
    const doc = DOCTRINES[selectedKeys[i]];
    const randomName = `${NAMES[Math.floor(Math.random() * NAMES.length)]} #${Math.floor(Math.random() * 90 + 10)}`;

    await db.presidentCandidate.create({
      data: {
        name: randomName,
        avatar: doc.avatar,
        doctrine: doc.code,
        doctrineTitle: doc.title,
        manifesto: doc.manifesto,
        votesCount: 0
      }
    });
  }
}

// Підбиття підсумків 24-годинних Виборів
async function processElectionResults(gov: any) {
  const topCandidate = await db.presidentCandidate.findFirst({
    orderBy: { votesCount: 'desc' }
  });

  const nextEndsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  if (topCandidate && topCandidate.votesCount > 0) {
    const doc = DOCTRINES[topCandidate.doctrine] || DOCTRINES.TECHNOCRAT;
    await db.government.update({
      where: { id: "singleton" },
      data: {
        presidentName: topCandidate.name,
        presidentAvatar: topCandidate.avatar,
        doctrine: topCandidate.doctrine,
        doctrineTitle: doc.title,
        manifesto: doc.manifesto,
        approvalRating: Math.round(50 + Math.random() * 35),
        electionEndsAt: nextEndsAt
      }
    });

    await generatePresidentialDecree({
      presidentName: topCandidate.name,
      doctrine: topCandidate.doctrine
    });
  } else {
    const candidates = await db.presidentCandidate.findMany();
    if (candidates.length > 0) {
      const winner = candidates[Math.floor(Math.random() * candidates.length)];
      const doc = DOCTRINES[winner.doctrine] || DOCTRINES.TECHNOCRAT;
      await db.government.update({
        where: { id: "singleton" },
        data: {
          presidentName: winner.name,
          presidentAvatar: winner.avatar,
          doctrine: winner.doctrine,
          doctrineTitle: doc.title,
          manifesto: doc.manifesto,
          approvalRating: 60.0,
          electionEndsAt: nextEndsAt
        }
      });
    }
  }

  await db.presidentVote.deleteMany();
  await generateCandidates();
}

// Генерація Указу Президента залежно від ідеології
async function generatePresidentialDecree(gov: any) {
  const doc = DOCTRINES[gov.doctrine] || DOCTRINES.TECHNOCRAT;
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000); // Діє 12 годин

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
      expiresAt
    }
  });
}

// Розрахунок Демократичного ВЕТО (якщо більше 50% проголосували ПРОТИ указу)
export async function checkDecreeVetoStatus(decreeId: string) {
  const totalUsers = await db.user.count();
  const vetoVotes = await db.decreeVote.count({
    where: { decreeId, voteType: "VETO" }
  });

  const vetoPercentage = totalUsers > 0 ? (vetoVotes / totalUsers) * 100 : 0;

  if (vetoPercentage >= 50.0) {
    const decree = await db.presidentialDecree.findUnique({ where: { id: decreeId } });
    if (decree && !decree.isVetoed) {
      if (decree.effectType === "MINING_TAX") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: { dirtMiningTax: 2.0, p2pTradeTax: 1.5 }
        });
        await db.presidentActionLog.create({
          data: {
            title: `🛑 Демократичне ВЕТО Громадян: Податок скасовано!`,
            description: `Громадяни ветували Указ про підвищення податку до ${decree.effectValue}%. Податок видобутку повернено до базових 2.0%!`,
            actionType: "POLICY_CHANGE",
            amountSpent: 0
          }
        });
      }
      await db.presidentialDecree.update({
        where: { id: decreeId },
        data: { isVetoed: true }
      });
    }
    return { vetoed: true, percentage: vetoPercentage };
  }

  return { vetoed: false, percentage: vetoPercentage };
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

// 🤖 АВТОНОМНИЙ ДВИГУН РІШЕНЬ ШІ-ПРЕЗИДЕНТА
export async function tickPresidentAutonomousActions(gov: any) {
  try {
    const budget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    if (!budget) return;

    // Перевіряємо чи ШІ-Президент робив дію протягом останніх 15 хвилин
    const lastAction = await db.presidentActionLog.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    const FIFTEEN_MIN = 15 * 60 * 1000;
    const shouldTakeAction = !lastAction || (Date.now() - new Date(lastAction.createdAt).getTime()) > FIFTEEN_MIN;

    if (shouldTakeAction && budget.treasury >= 10000) {
      const docCode = gov.doctrine || "TECHNOCRAT";
      const ALLOC_AMT = 10000;

      if (docCode === "TECHNOCRAT") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: {
            treasury: { decrement: ALLOC_AMT },
            miningFund: { increment: ALLOC_AMT },
            dirtMiningTax: 1.0
          }
        });
        await db.presidentActionLog.create({
          data: {
            title: `🤖 ШІ-Президент (${gov.presidentName}): Інвестиція 10,000 Dirt у розбудову шахт`,
            description: `Президент-Технократ самостійно ухвалив рішення спрямувати 10,000 Dirt у Фонд Майнінгу та знизив податок на видобуток до 1.0%.`,
            actionType: "BUDGET_ALLOCATION",
            amountSpent: ALLOC_AMT
          }
        });
      } else if (docCode === "HAWK") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: {
            treasury: { decrement: ALLOC_AMT },
            defenseFund: { increment: ALLOC_AMT },
            dirtMiningTax: 4.0
          }
        });
        await db.presidentActionLog.create({
          data: {
            title: `🦅 ШІ-Президент (${gov.presidentName}): Підсилення Фонду Оборони на 10,000 Dirt`,
            description: `Президент-Яструб самостійно ухвалив рішення зміцнити кордони та ввів 4.0% військовий збір з майнінгу.`,
            actionType: "BUDGET_ALLOCATION",
            amountSpent: ALLOC_AMT
          }
        });
      } else if (docCode === "POPULIST") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: {
            treasury: { decrement: ALLOC_AMT },
            socialFund: { increment: ALLOC_AMT }
          }
        });
        await db.presidentActionLog.create({
          data: {
            title: `📢 ШІ-Президент (${gov.presidentName}): Соціальна виплата 10,000 Dirt у Фонд Допомоги`,
            description: `Президент-Популіст спрямував кошторис у Соціальний Фонд для підтримки громадян та новачків.`,
            actionType: "BUDGET_ALLOCATION",
            amountSpent: ALLOC_AMT
          }
        });
      } else if (docCode === "LAISSEZ_FAIRE") {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: {
            p2pTradeTax: 0.5,
            forexTax: 1.0
          }
        });
        await db.presidentActionLog.create({
          data: {
            title: `🗽 ШІ-Президент (${gov.presidentName}): Ліквідація ринкових мит`,
            description: `Президент-Лібертаріанець скасував регуляторні бар'єри: P2P мито 0.5%, FOREX мито 1.0%.`,
            actionType: "TAX_CHANGE"
          }
        });
      } else {
        await db.stateBudget.update({
          where: { id: "singleton" },
          data: {
            treasury: { decrement: ALLOC_AMT },
            reserveFund: { increment: ALLOC_AMT }
          }
        });
        await db.presidentActionLog.create({
          data: {
            title: `🏛️ ШІ-Президент (${gov.presidentName}): Зміцнення Страхового Резерву Країни`,
            description: `Президент виділив 10,000 Dirt для поповнення Страхового Гарантійного Резерву.`,
            actionType: "BUDGET_ALLOCATION",
            amountSpent: ALLOC_AMT
          }
        });
      }
    }

    // 🏗️ ШІ-ПРЕЗИДЕНТ АНАЛІЗУЄ ДЕФІЦИТИ ТА БЕЗРОБІТТЯ (АВТОНОМНЕ БУДІВНИЦТВО 25,000 Dirt)
    const currStateBudget = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    const resources = await db.stateResource.findUnique({ where: { id: "singleton" } });
    const COST = 25000;
    const SAFETY_BUFFER = 10000; // Резерв для сплати закордонної оренди приміщень

    if (currStateBudget && resources && currStateBudget.treasury >= (COST + SAFETY_BUFFER)) {
      let neededType: "FARM" | "MINE" | "WORKSHOP" | "MEDICAL_CENTER" | null = null;
      let reasonName = "";
      let buildReasonDesc = "";

      // 1. Перевірка 🛑 Дефіциту Товарів
      if (resources.foodStock < 500) {
        neededType = "FARM";
        reasonName = "🌾 Біо-Ферма";
        buildReasonDesc = "зауважив дефіцит Біо-харчування на ринку";
      } else if (resources.medStock < 100) {
        neededType = "MEDICAL_CENTER";
        reasonName = "🏥 Медцентр";
        buildReasonDesc = "зауважив дефіцит Медикаментів у країні";
      } else if (resources.toolStock < 150) {
        neededType = "WORKSHOP";
        reasonName = "🛠️ Майстерня";
        buildReasonDesc = "зауважив дефіцит Інструментів для видобутку";
      } else if (resources.gemStock < 300) {
        neededType = "MINE";
        reasonName = "💎 Копальня";
        buildReasonDesc = "зауважив дефіцит Драгоцінностей на ринку";
      }

      // 2. Якщо дефіциту немає — перевірка 💼 БЕЗРОБІТТЯ (дефіцит вакансій)
      if (!neededType) {
        const allFacilities = await db.stateFacility.findMany({ include: { assignedWorms: true } });
        const totalCapacity = allFacilities.reduce((sum: number, f: any) => sum + (f.capacity || 25), 0);
        const totalEmployed = allFacilities.reduce((sum: number, f: any) => sum + f.assignedWorms.length, 0);
        const totalActiveWorms = await db.worm.count({ where: { ownerId: { not: null } } });
        const unemployedWorms = Math.max(0, totalActiveWorms - totalEmployed);

        const isCapacityFull = totalCapacity === 0 || (totalEmployed / totalCapacity) >= 0.80;

        if (unemployedWorms >= 3 || isCapacityFull) {
          neededType = "FARM";
          reasonName = "🌾 Біо-Ферма";
          buildReasonDesc = `виявив ризик безробіття (заповненість місць: ${Math.round((totalEmployed / Math.max(1, totalCapacity)) * 100)}%, непрацевлаштовано: ${unemployedWorms} черв'яків)`;
        }
      }

      if (neededType) {
        const currentCount = await db.stateFacility.count({ where: { type: neededType } });
        await db.$transaction([
          db.stateBudget.update({
            where: { id: "singleton" },
            data: { treasury: { decrement: COST } }
          }),
          db.stateFacility.create({
            data: {
              name: `${reasonName} №${currentCount + 1}`,
              type: neededType,
              capacity: 25,
              level: 1,
              outputRate: 150.0
            }
          }),
          db.presidentActionLog.create({
            data: {
              title: `🏗️ Автономне Будівництво ШІ-Президентом: ${reasonName}`,
              description: `ШІ-Президент ${buildReasonDesc} та виділив 25,000 Dirt з Казни на побудову нових робочих місць.`,
              actionType: "INFRASTRUCTURE_BUILD",
              amountSpent: COST
            }
          })
        ]);
      }
    }

    // 📉 🎛️ ДИНАМІЧНЕ АВТОНОМНЕ РЕГУЛЮВАННЯ ПОДАТКІВ ШІ-ПРЕЗИДЕНТОМ (ПОКРИТТЯ ДЕФІЦИТУ ДО БАЛАНСУ)
    const currentBudgetCheck = await db.stateBudget.findUnique({ where: { id: "singleton" } });
    const currentGov = await db.government.findUnique({ where: { id: "singleton" } });

    if (currentBudgetCheck && currentGov) {
      const activeFacCount = await db.stateFacility.count();
      const rentOutflow = activeFacCount * 50;

      // Підрахунок оподатковуваної бази
      const empWorms = await db.worm.findMany({
        where: { facilityId: { not: null }, ownerId: { not: null } },
        include: { equipment: true }
      });

      let taxableBaseGross = 0;
      for (const w of empWorms) {
        const gross = (w.hashRate + (w.equipment?.bonusRate || 0)) * 0.9;
        const wage = gross * (((w as any).wagePercent ?? 20.0) / 100);
        taxableBaseGross += (gross - wage);
      }

      const curTaxRate = currentBudgetCheck.dirtMiningTax; // e.g. 3.5
      const estTaxRevenue = (taxableBaseGross * curTaxRate) / 100;

      // 🚨 ДЕФІЦИТ: Якщо Казна < 15,000 Dirt або Податки не покривають Оренду (підвищуємо до повного покриття, макс 15%)
      if ((currentBudgetCheck.treasury < 15000 || estTaxRevenue < rentOutflow) && curTaxRate < 15.0) {
        // Обчислюємо точну необхідну ставку для перекриття оренди + 10% запасу
        let requiredTaxRate = taxableBaseGross > 0
          ? Math.ceil(((rentOutflow * 1.1) / taxableBaseGross) * 100 * 10) / 10
          : curTaxRate + 1.0;
        
        let targetTax = Math.min(15.0, Math.max(curTaxRate + 0.5, requiredTaxRate));
        targetTax = Math.round(targetTax * 10) / 10;

        if (targetTax > curTaxRate) {
          const newTradeTax = Math.min(10.0, Math.round((targetTax * 0.7) * 10) / 10);
          await db.stateBudget.update({
            where: { id: "singleton" },
            data: { dirtMiningTax: targetTax, p2pTradeTax: newTradeTax }
          });
          
          const decreeDesc = `Оскільки оренда споруд (${rentOutflow} Dirt/хв) перевищує податки (+${Math.round(estTaxRevenue)} Dirt/хв), ШІ-Президент вимушено підвищив податок видобутку з ${curTaxRate}% до ${targetTax}% для перекриття дефіциту.`;

          // Створюємо офіційний ДЕКРЕТ, який громадяни можуть ВЕТУВАТИ!
          await db.presidentialDecree.create({
            data: {
              title: `📜 Указ ШІ-Президента: Антикризове підвищення податку до ${targetTax}%`,
              description: decreeDesc,
              doctrine: currentGov.doctrine || "TECHNOCRAT",
              effectType: "MINING_TAX",
              effectValue: targetTax,
              expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000)
            }
          });

          await db.presidentActionLog.create({
            data: {
              title: `📜 Указ ШІ-Президента: Антикризове підвищення податку до ${targetTax}%`,
              description: decreeDesc,
              actionType: "POLICY_CHANGE",
              amountSpent: 0
            }
          });
        }

        // 🗑️ ЛІКВІДАЦІЯ ЗБИТКОВИХ ПОРОЖНІХ СПОРУД ПРИ ДЕФІЦИТІ
        // Якщо Казна в мінусі/дефіциті — закриваємо споруду без робітників, щоб зрізати 50 Dirt/хв оренди!
        const emptyFacility = await db.stateFacility.findFirst({
          where: { assignedWorms: { none: {} } },
          orderBy: { createdAt: "desc" }
        });

        if (emptyFacility) {
          await db.stateFacility.delete({ where: { id: emptyFacility.id } });
          await db.presidentActionLog.create({
            data: {
              title: `🗑️ Ликвідація збиткового об'єкта: ${emptyFacility.name}`,
              description: `Через бюджетний дефіцит ШІ-Президент закрив споруду '${emptyFacility.name}' без робітників, вивільнивши -50 Dirt/хв закордонної оренди!`,
              actionType: "INFRASTRUCTURE_BUILD",
              amountSpent: 0
            }
          });
        }
      }
      // 🟢 ПРОФІЦИТ: Якщо Казна > 60,000 Dirt ТА податки перевищують оренду — знижуємо для стимулювання
      else if (currentBudgetCheck.treasury > 60000 && estTaxRevenue > (rentOutflow * 1.3) && curTaxRate > 2.0) {
        const targetTax = Math.max(2.0, Math.round((curTaxRate - 0.5) * 10) / 10);
        if (targetTax < curTaxRate) {
          const newTradeTax = Math.max(1.5, Math.round((targetTax * 0.7) * 10) / 10);
          await db.stateBudget.update({
            where: { id: "singleton" },
            data: { dirtMiningTax: targetTax, p2pTradeTax: newTradeTax }
          });
          await db.presidentActionLog.create({
            data: {
              title: `📜 Указ ШІ-Президента: Зниження податкового навантаження до ${targetTax}%`,
              description: `Завдяки профіциту Казни (${Math.round(currentBudgetCheck.treasury)} Dirt) ШІ-Президент знизив податок з ${curTaxRate}% до ${targetTax}% для підтримки робітників.`,
              actionType: "POLICY_CHANGE",
              amountSpent: 0
            }
          });
        }
      }

      if (currentBudgetCheck.treasury < 10000) {
        const penalizedRating = Math.max(10, currentGov.approvalRating - 3);
        await db.government.update({
          where: { id: "singleton" },
          data: { approvalRating: penalizedRating }
        });
      }

      // 😡 НАРОДНЕ НЕВДОВОЛЕННЯ ВИСОКИМИ ПОДАТКАМИ (> 3.0%)
      if (curTaxRate > 3.0) {
        const excessTax = curTaxRate - 3.0;
        const taxPenalty = Math.round(excessTax * 2); // -2% рейтингу довіри за кожен +1% високого податку
        if (taxPenalty > 0) {
          const updatedGov = await db.government.findUnique({ where: { id: "singleton" } });
          if (updatedGov) {
            const penalizedRating = Math.max(10, updatedGov.approvalRating - taxPenalty);
            await db.government.update({
              where: { id: "singleton" },
              data: { approvalRating: penalizedRating }
            });
          }
        }
      }
    }

    // Динамічний перерахунок рейтингу схвалення на основі оцінок гравців 👍 vs 👎
    const totalRatings = await db.presidentActionLog.aggregate({
      _sum: {
        supportVotesCount: true,
        condemnVotesCount: true
      }
    });

    const sup = totalRatings._sum.supportVotesCount || 0;
    const con = totalRatings._sum.condemnVotesCount || 0;

    if (sup + con > 0 && currentGov) {
      const calculatedRating = Math.min(95, Math.max(10, Math.round((sup / (sup + con)) * 100)));
      await db.government.update({
        where: { id: "singleton" },
        data: { approvalRating: calculatedRating }
      });
    }
  } catch (e) {
    console.error("[AutonomousPresident Error]", e);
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
