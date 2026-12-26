import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { licenseBlockedReason } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (licenseBlockedReason()) {
    return NextResponse.json({ error: "license-blocked" }, { status: 403 });
  }
  try {
    const items = await prisma.faqItem.findMany({
      orderBy: { order: "asc" },
      select: { id: true, category: true, question: true, answer: true },
    });
    return NextResponse.json({ items }, { status: 200 });
  } catch {
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}
