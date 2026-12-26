import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GapReport } from "@/components/report/GapReport";
import { calculateGap, type GapAnalysisInput } from "@/lib/calculator";
import { moneyFromDb, serializeLeadMoney } from "@/lib/money";
import { prisma } from "@/lib/db";
import { verifyReportToken } from "@/lib/report-token";

export const dynamic = "force-dynamic";

// عنوان عمومی است تا نام مشتری بدون توکن معتبر لو نرود.
export const metadata: Metadata = { title: "گزارش تحلیل شکاف پوشش بیمه عمر" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;

  // گزارش اطلاعات مالی دارد؛ فقط با لینک امضاشده باز می‌شود.
  if (!verifyReportToken(id, token)) notFound();

  let lead;
  try {
    lead = await prisma.lead.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        monthlyIncome: true,
        dependents: true,
        debt: true,
        currentCoverage: true,
        savings: true,
        annualExpenses: true,
        goalDescription: true,
        createdAt: true,
      },
    });
  } catch {
    notFound();
  }

  if (!lead) notFound();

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

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <GapReport
        lead={{ ...serializeLeadMoney(lead), createdAt: lead.createdAt.toISOString() }}
        gap={gapResult}
      />
    </div>
  );
}
