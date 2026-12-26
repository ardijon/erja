import { NextRequest, NextResponse } from "next/server";

import { calculateGap, type GapAnalysisInput } from "@/lib/calculator";
import { moneyFromDb, serializeLeadMoney } from "@/lib/money";
import { prisma } from "@/lib/db";
import { verifyReportToken } from "@/lib/report-token";
import { licenseBlockedReason } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  if (licenseBlockedReason()) {
    return NextResponse.json({ error: "license-blocked" }, { status: 403 });
  }
  const { id } = await params;

  // گزارش اطلاعات مالی دارد؛ فقط با توکن امضاشده. پاسخ ۴۰۴ است تا وجود
  // سرنخ هم برای کسی که لینک معتبر ندارد معلوم نشود.
  if (!verifyReportToken(id, request.nextUrl.searchParams.get("token"))) {
    return NextResponse.json({ error: "گزارش یافت نشد" }, { status: 404 });
  }

  try {
    const lead = await prisma.lead.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        monthlyIncome: true,
        dependents: true,
        debt: true,
        estimatedCover: true,
        currentCoverage: true,
        savings: true,
        annualExpenses: true,
        goalDescription: true,
        createdAt: true,
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "گزارش یافت نشد" }, { status: 404 });
    }

    let gapResult = null;
    if (lead.monthlyIncome != null && lead.dependents != null) {
      const input: GapAnalysisInput = {
        monthlyIncome: Number(lead.monthlyIncome),
        dependents: lead.dependents,
        debt: moneyFromDb(lead.debt) ?? 0,
        currentCoverage: moneyFromDb(lead.currentCoverage) ?? 0,
        savings: moneyFromDb(lead.savings) ?? 0,
        annualExpenses: moneyFromDb(lead.annualExpenses) ?? 0,
      };
      try {
        gapResult = calculateGap(input);
      } catch {
        gapResult = null;
      }
    }

    return NextResponse.json({ lead: serializeLeadMoney(lead), gap: gapResult }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "خطا در بارگذاری گزارش" }, { status: 500 });
  }
}
