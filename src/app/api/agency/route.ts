import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id;

    const cb = await prisma.centralBank.findUnique({ where: { id: "singleton" } });
    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const user = userId ? await prisma.user.findUnique({
      where: { id: userId },
      include: { loans: true, coalition: true, newspapers: true }
    }) : null;

    const usdRate = state ? state.usdRate : 40.0;
    const eurRate = state ? state.eurRate : 42.5;

    // Розрахунок рівня ризику інфляції (0% - 100%)
    const inflationRisk = Math.min(100, Math.max(10, Math.floor((usdRate / 100) * 100)));

    // Аналіз рекомендацій
    const recommendations: string[] = [];
    const warnings: string[] = [];

    if (usdRate > 60 || eurRate > 65) {
      warnings.push("⚠️ Високий ризик інфляції Землі! Курс USD/EUR критично зростає.");
      recommendations.push("💡 Радимо не тримати великі суми в готівці Dirt, а інвестувати у цінних черв'яків та екіпірування.");
    } else {
      recommendations.push("✅ Інфляційний стан стабільний. Готівка Dirt зберігає купівельну спроможність.");
    }

    if (cb && cb.keyRate > 15) {
      warnings.push(`⚠️ Облікова ставка ЦБ висока (${cb.keyRate.toFixed(1)}%). Кредити дуже дорогі!`);
      recommendations.push("💡 Не беріть нових кредитів до стабілізації облікової ставки.");
    }

    if (user) {
      if (user.loans.length > 0) {
        const overdueLoans = user.loans.filter(l => new Date(l.dueDate) < new Date());
        if (overdueLoans.length > 0) {
          warnings.push("🚨 КРИТИЧНО: У вас є прострочені кредити! Негайно погасіть їх, щоб уникнути конфіскації черв'яків!");
        } else {
          recommendations.push("⏰ Пам'ятайте: Кредити мають термін 5 хвилин. Погасіть їх завчасно.");
        }
      }

      if (user.coalition && user.coalition.treasury < 200) {
        warnings.push(`⚠️ Казна вашої коаліції '${user.coalition.name}' становить лише ${Math.floor(user.coalition.treasury)} Dirt! Утримання коштує 50 Dirt/хв.`);
      }

      if (user.newspapers.length > 0) {
        if (user.balance < 100) {
          warnings.push("⚠️ Ваш баланс низький для утримання видавництва (25 Dirt/хв). Газету може бути закрито.");
        }
      }
    }

    return NextResponse.json({
      inflationRisk,
      usdRate,
      eurRate,
      keyRate: cb?.keyRate || 5.0,
      gdp: cb?.gdp || 500000,
      warnings,
      recommendations
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
