import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { executeTickIfNeeded } from "@/lib/tickEngine";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await executeTickIfNeeded();

    let session = null;
    let userId: string | null = null;
    try {
      session = await getServerSession(authOptions);
      userId = (session?.user as any)?.id || null;
    } catch (e) {
      session = null;
      userId = null;
    }

    const [cb, state, cbState, stateBudget, moneySupplyHistory, lastIntervention] = await Promise.all([
      prisma.centralBank.findUnique({ where: { id: "singleton" } }),
      prisma.systemState.findUnique({ where: { id: "singleton" } }),
      (prisma as any).cbState.findUnique({ where: { id: "singleton" } }),
      (prisma as any).stateBudget.findUnique({ where: { id: "singleton" } }),
      (prisma as any).moneySupplyStats.findMany({ orderBy: { createdAt: 'desc' }, take: 1 }),
      (prisma as any).cbInterventionLog.findFirst({ orderBy: { createdAt: 'desc' } })
    ]);

    const banks = await prisma.bank.findMany({
      include: {
        owner: { select: { username: true } },
        loans: { select: { id: true } },
        wormLoans: { select: { id: true } }
      },
      orderBy: { createdAt: 'asc' }
    });
    const myLoans = userId
      ? await prisma.loan.findMany({ where: { userId }, include: { bank: { select: { name: true } } } })
      : [];
    const myBonds = userId
      ? await prisma.bond.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
      : [];

    const cbReserveWorms = await prisma.worm.findMany({
      where: { ownerId: null, isForSale: false },
      take: 50,
      orderBy: { hashRate: 'desc' }
    });

    const moneySupply = moneySupplyHistory[0] || { m0: 100000, m1: 150000, m2: 250000 };
    const synchronizedCb = cb ? {
      ...cb,
      keyRate: cbState?.keyRate ?? cb.keyRate,
      bailoutFund: stateBudget?.socialFund ?? cb.bailoutFund ?? 25000,
      gdp: moneySupply.m2 || cb.gdp || 250000
    } : cb;

    const cbWormsCount = cbReserveWorms.length;
    const cbWormsHashRate = cbReserveWorms.reduce((s, w) => s + (w.hashRate || 0), 0);

    return NextResponse.json({
      centralBank: synchronizedCb,
      cbState,
      stateBudget,
      systemState: state,
      moneySupply,
      lastIntervention,
      cbWormsCount,
      cbWormsHashRate,
      banks,
      myLoans,
      myBonds,
      cbReserveWorms
    });
  } catch (error: any) {
    console.error("BANK GET ERROR:", error);
    return NextResponse.json({ message: error?.message || "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    const userId = (session.user as any).id;

    const { action, amount, bankId, loanId } = await req.json();

    // 🏛️ ВНЕСЕННЯ ДЕПОЗИТУ У БАНК (Поповнення резерву банку гравцем)
    if (action === "DEPOSIT_TO_BANK") {
      const depAmount = Number(amount);
      if (!depAmount || depAmount < 100) {
        return NextResponse.json({ message: "Мінімальна сума депозиту: 100 Dirt" }, { status: 400 });
      }

      const bank = await prisma.bank.findUnique({ where: { id: bankId } });
      if (!bank || bank.isBankrupt || bank.isClosedByCB) {
        return NextResponse.json({ message: "Банк не приймає депозити" }, { status: 400 });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < depAmount) {
        return NextResponse.json({ message: "Недостатньо коштів на балансі!" }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { balance: { decrement: depAmount } }
        }),
        prisma.bank.update({
          where: { id: bankId },
          data: { reserve: { increment: depAmount } }
        })
      ]);

      return NextResponse.json({ message: `✅ Успішно внесено депозит ${depAmount} Dirt у банк "${bank.name}"! Резерви банку поповнено.` });
    }

    if (action === "CLOSE_BANK") {
      const bank = await prisma.bank.findUnique({ where: { id: bankId } });
      if (!bank) {
        return NextResponse.json({ message: "Банк не знайдено" }, { status: 404 });
      }

      if (bank.ownerId !== userId) {
        return NextResponse.json({ message: "❌ Закрити банк може лише власник цього банку або Центральний Банк регулятором!" }, { status: 403 });
      }

      await prisma.bank.update({
        where: { id: bankId },
        data: { isClosedByCB: true }
      });

      return NextResponse.json({ message: `🛑 Банк "${bank.name}" успішно закрито власником.` });
    }

    if (action === "BUY_BOND") {
      const bondAmount = Number(amount);
      if (!bondAmount || bondAmount < 500) {
        return NextResponse.json({ message: "Мінімальна сума придбання облігацій: 500 Dirt" }, { status: 400 });
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.balance < bondAmount) {
        return NextResponse.json({ message: "Недостатньо коштів на балансі!" }, { status: 400 });
      }

      const dueDate = new Date(Date.now() + 15 * 60 * 1000);

      const bond = await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: bondAmount } }
        });

        await tx.centralBank.update({
          where: { id: "singleton" },
          data: { bailoutFund: { increment: bondAmount } }
        });

        return await tx.bond.create({
          data: {
            userId,
            amount: bondAmount,
            interestRate: 12.0,
            dueDate
          }
        });
      });

      return NextResponse.json({ message: "Антиінфляційні Облігації успішно придбано!", bond });
    }

    if (action === "TAKE") {
      const takeAmount = Number(amount);
      if (!takeAmount || takeAmount <= 0 || takeAmount > 50000) {
        return NextResponse.json({ message: "Невірну суму вказано (макс. 50,000 Dirt)" }, { status: 400 });
      }

      let interestRate = 5.0;
      let requiresOwnerApproval = false;
      let targetBank = null;

      if (bankId) {
        targetBank = await prisma.bank.findUnique({ where: { id: bankId } });
        if (!targetBank || targetBank.isBankrupt || targetBank.isClosedByCB) {
          return NextResponse.json({ message: "Банк не може видати цей кредит" }, { status: 400 });
        }
        if (targetBank.reserve < takeAmount * 1.25) {
          return NextResponse.json({ message: `❌ Банк не має достатньо вільних резервів! (Захист RRR 25%).` }, { status: 400 });
        }
        interestRate = targetBank.interestRate;
        if (targetBank.ownerId && targetBank.ownerId !== userId) {
          requiresOwnerApproval = true;
        }
      } else {
        const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
        if (cb) interestRate = cb.keyRate;
      }

      if (requiresOwnerApproval) {
        const loan = await (prisma as any).loan.create({
          data: {
            userId,
            bankId,
            amount: takeAmount,
            interestRate,
            status: "PENDING",
            isApprovedByOwner: false,
            dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000)
          }
        });
        return NextResponse.json({ message: "📩 Заявку на кредит відправлено на затвердження власникові банку!", loan });
      }

      const result = await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { increment: takeAmount } }
        });

        if (bankId) {
          await tx.bank.update({
            where: { id: bankId },
            data: { reserve: { decrement: takeAmount } }
          });
        }

        const dueDate = new Date(Date.now() + 15 * 60 * 1000);

        const loan = await (tx as any).loan.create({
          data: {
            userId,
            bankId: bankId || null,
            amount: takeAmount,
            interestRate,
            status: "APPROVED",
            isApprovedByOwner: true,
            dueDate
          }
        });
        return loan;
      });

      return NextResponse.json({ message: "Кредит успішно отримано!", loan: result });
    }

    if (action === "REPAY") {
      const loan = await prisma.loan.findUnique({ where: { id: loanId } });
      if (!loan || loan.userId !== userId) {
        return NextResponse.json({ message: "Кредит не знайдено" }, { status: 400 });
      }

      const repayAmount = Math.round(loan.amount * (1 + loan.interestRate / 100));

      await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user || user.balance < repayAmount) {
          throw new Error(`Недостатньо коштів! Потрібно ${repayAmount} Dirt.`);
        }

        await tx.user.update({
          where: { id: userId },
          data: { balance: { decrement: repayAmount } }
        });

        if (loan.bankId) {
          await tx.bank.update({
            where: { id: loan.bankId },
            data: { reserve: { increment: repayAmount } }
          });
        } else {
          await tx.centralBank.update({
            where: { id: "singleton" },
            data: { bailoutFund: { increment: repayAmount } }
          });
        }

        await tx.loan.delete({ where: { id: loanId } });
      });

      return NextResponse.json({ message: "Кредит успішно погашено!" });
    }

    if (action === "APPROVE_LOAN") {
      const loan = await (prisma as any).loan.findUnique({
        where: { id: loanId },
        include: { bank: true }
      });
      if (!loan || !loan.bank || loan.bank.ownerId !== userId) {
        return NextResponse.json({ message: "Немає прав на затвердження цього кредиту" }, { status: 403 });
      }

      await (prisma as any).$transaction([
        prisma.user.update({
          where: { id: loan.userId },
          data: { balance: { increment: loan.amount } }
        }),
        prisma.bank.update({
          where: { id: loan.bankId },
          data: { reserve: { decrement: loan.amount } }
        }),
        (prisma as any).loan.update({
          where: { id: loan.id },
          data: { status: "APPROVED", isApprovedByOwner: true }
        })
      ]);

      return NextResponse.json({ message: `✅ Кредит ${loan.amount} Dirt затверджено та перераховано позичальнику!` });
    }

    if (action === "REJECT_LOAN") {
      const loan = await (prisma as any).loan.findUnique({
        where: { id: loanId },
        include: { bank: true }
      });
      if (!loan || !loan.bank || loan.bank.ownerId !== userId) {
        return NextResponse.json({ message: "Немає прав" }, { status: 403 });
      }

      await (prisma as any).loan.update({
        where: { id: loan.id },
        data: { status: "REJECTED" }
      });

      return NextResponse.json({ message: "❌ Заявку на кредит відхилено." });
    }

    return NextResponse.json({ message: "Невідома дія" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Помилка" }, { status: 400 });
  }
}
