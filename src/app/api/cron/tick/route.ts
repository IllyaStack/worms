import { NextResponse } from "next/server";
import { executeTickIfNeeded } from "@/lib/tickEngine";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await executeTickIfNeeded();
    return NextResponse.json({ success: true, message: "Economy tick executed successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
