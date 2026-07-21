import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const state = await prisma.systemState.findUnique({ where: { id: "singleton" } });
    const usdRate = state ? state.usdRate : 40.0;
    const eurRate = state ? state.eurRate : 42.5;
    const currencyName = state ? state.currencyName : "Dirt";
    const currencyVersion = state ? state.currencyVersion : 1;

    const dirtInUsd = 1 / usdRate;
    const dirtInEur = 1 / eurRate;

    return NextResponse.json({
      usdRate,
      eurRate,
      currencyName,
      currencyVersion,
      dirtInUsd,
      dirtInEur,
      updatedAt: state?.updatedAt || new Date()
    });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}
