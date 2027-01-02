import { NextResponse } from "next/server";
import { getAuthContext } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.profile.is_active) {
    return NextResponse.json({ dashboardHref: null });
  }
  return NextResponse.json({
    dashboardHref: ctx.profile.role === "admin" ? "/admin" : "/portal",
  });
}
