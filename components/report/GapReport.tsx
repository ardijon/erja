"use client";

import * as React from "react";
import { Printer, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SealMark } from "@/components/shared/SealMark";
import { formatCurrencyIRT, formatNumberFa, toPersianDigits } from "@/lib/format";

interface ReportLead {
  id: string;
  name: string;
  monthlyIncome: number | null;
  dependents: number | null;
  debt: number | null;
  currentCoverage: number | null;
  savings: number | null;
  annualExpenses: number | null;
  goalDescription: string | null;
  createdAt: string;
}

interface GapData {
  coverageGap: number;
  estimatedCover: number;
  breakdown: {
    annualNeed: number;
    currentCoverage: number;
    savings: number;
    debt: number;
    dependentAllowance: number;
  };
  meta: { formulaVersion: string };
}

export function GapReport({ lead, gap }: { lead: ReportLead; gap: GapData | null }) {
  function handlePrint() {
    window.print();
  }

  function handleShare() {
    if (navigator.share) {
      navigator.share({
        title: `گزارش تحلیل بیمه — ${lead.name}`,
        text: "گزارش تحلیل شکاف پوشش بیمه عمر",
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  }

  const persianDate = React.useMemo(() => {
    try {
      return new Date(lead.createdAt).toLocaleDateString("fa-IR", {
        year: "numeric", month: "long", day: "numeric",
      });
    } catch {
      return lead.createdAt.slice(0, 10);
    }
  }, [lead.createdAt]);

  return (
    <div className="flex flex-col gap-6">
      {/* دکمه‌های عملیات — مخفی در چاپ */}
      <div className="flex gap-3 no-print">
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="ms-1 size-4" />
          چاپ گزارش
        </Button>
        <Button variant="outline" size="sm" onClick={handleShare}>
          <Share2 className="ms-1 size-4" />
          اشتراک‌گذاری
        </Button>
      </div>

      {/* گزارش — قابل چاپ */}
      <div className="rounded-xl border bg-card p-6 sm:p-8">
        {/* هدر گزارش */}
        <div className="flex items-start justify-between border-b pb-4">
          <div>
            <h1 className="text-lg font-bold">گزارش تحلیل شکاف پوشش بیمه عمر</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              تاریخ: {toPersianDigits(persianDate)}
            </p>
          </div>
          <SealMark className="size-12 opacity-10" />
        </div>

        {/* اطلاعات شخص */}
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-bold text-primary-strong">اطلاعات متقاضی</h2>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <span className="text-muted-foreground">نام: </span>
              <span className="font-medium">{lead.name}</span>
            </div>
            {lead.monthlyIncome != null && (
              <div>
                <span className="text-muted-foreground">درآمد ماهانه: </span>
                <span className="font-medium">{formatCurrencyIRT(lead.monthlyIncome)}</span>
              </div>
            )}
            {lead.dependents != null && (
              <div>
                <span className="text-muted-foreground">افراد وابسته: </span>
                <span className="font-medium">{formatNumberFa(lead.dependents)} نفر</span>
              </div>
            )}
          </div>
        </div>

        {gap && (
          <>
            {/* خلاصه شکاف */}
            <div className="mt-6 rounded-lg border border-primary/25 bg-primary/[0.04] p-4 text-center">
              <p className="text-xs font-medium text-primary-strong">شکاف پوشش بیمه عمر شما</p>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                اگر اتفاقی برایتان بیفتد، این مبلغ برای تأمین زندگی خانواده‌تان کم دارید
              </p>
              <p className="mt-2 text-3xl font-bold text-primary-strong">
                {gap.coverageGap > 0 ? formatCurrencyIRT(gap.coverageGap) : "شکافی ندارید"}
              </p>
              {gap.coverageGap <= 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  پوشش فعلی و پس‌انداز شما نیاز برآوردی خانواده را پوشش می‌دهد.
                </p>
              )}
              <p className="mt-1 text-sm">
                پوشش پیشنهادی: <span className="font-bold">{formatCurrencyIRT(gap.estimatedCover)}</span>
              </p>
            </div>

            {/* نمودار میله‌ای: پوشش لازم در برابر پوشش فعلی و پس‌انداز */}
            {(() => {
              const needed =
                gap.breakdown.annualNeed * 10 + gap.breakdown.dependentAllowance + gap.breakdown.debt;
              const have = gap.breakdown.currentCoverage + gap.breakdown.savings;
              const max = Math.max(needed, have, 1);
              const rows = [
                { label: "پوشش لازم خانواده", value: needed, barClass: "bg-pine" },
                { label: "پوشش فعلی + پس‌انداز", value: have, barClass: "bg-success" },
                ...(gap.coverageGap > 0
                  ? [{ label: "شکاف پوشش", value: gap.coverageGap, barClass: "bg-primary" }]
                  : []),
              ];
              return (
                <div className="mt-6">
                  <h2 className="mb-3 text-sm font-bold text-primary-strong">تصویر شکاف پوشش</h2>
                  <div
                    className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4"
                    role="img"
                    aria-label={`پوشش لازم ${formatCurrencyIRT(needed)}، پوشش فعلی و پس‌انداز ${formatCurrencyIRT(have)}${gap.coverageGap > 0 ? `، شکاف ${formatCurrencyIRT(gap.coverageGap)}` : ""}`}
                  >
                    {rows.map((r) => (
                      <div key={r.label} className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-medium">{r.label}</span>
                          <span className="tnum font-bold">{formatCurrencyIRT(r.value)}</span>
                        </div>
                        <div className="h-3.5 overflow-hidden rounded-full bg-border/50">
                          <div
                            className={`h-full rounded-full ${r.barClass}`}
                            style={{
                              width: `${Math.max(2, Math.round((r.value / max) * 100))}%`,
                              printColorAdjust: "exact",
                              WebkitPrintColorAdjust: "exact",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    <p className="text-[11px] leading-5 text-muted-foreground">
                      {gap.coverageGap > 0
                        ? "میله برنزی همان بخشی است که بیمه عمر باید تأمین کند تا خانواده به پوشش لازم برسد."
                        : "پوشش فعلی و پس‌انداز شما به پوشش لازم رسیده است."}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* جزئیات فرمول */}
            <div className="mt-6">
              <h2 className="mb-3 text-sm font-bold text-primary-strong">جزئیات محاسبه</h2>
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
                <div>
                  <div className="flex justify-between">
                    <span>هزینه سالانه زندگی × ۱۰ سال</span>
                    <span className="font-medium">{formatCurrencyIRT(gap.breakdown.annualNeed * 10)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    مجموع هزینه‌های زندگی خانواده برای ۱۰ سال — یعنی تا زمانی که خانواده به درآمد شما وابسته است
                  </p>
                </div>
                {gap.breakdown.dependentAllowance > 0 && (
                  <div>
                    <div className="flex justify-between">
                      <span>سهم وابستگان ({formatNumberFa(lead.dependents ?? 0)} نفر)</span>
                      <span className="font-medium">{formatCurrencyIRT(gap.breakdown.dependentAllowance)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      هزینه نگهداری و آینده هر فردی که مخارجش به شما وابسته است
                    </p>
                  </div>
                )}
                {gap.breakdown.debt > 0 && (
                  <div>
                    <div className="flex justify-between">
                      <span>بدهی‌ها و اقساط</span>
                      <span className="font-medium">{formatCurrencyIRT(gap.breakdown.debt)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      وام‌ها و اقساطی که در صورت نبود شما روی خانواده می‌ماند
                    </p>
                  </div>
                )}
                <div className="border-t border-border pt-2 text-destructive">
                  <div className="flex justify-between">
                    <span>پوشش فعلی بیمه عمر</span>
                    <span className="font-medium">−{formatCurrencyIRT(gap.breakdown.currentCoverage)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    مبلغی که الان از بیمه عمر دارید — این بخشی از نیاز را پوشش می‌دهد
                  </p>
                </div>
                {gap.breakdown.savings > 0 && (
                  <div className="text-destructive">
                    <div className="flex justify-between">
                      <span>پس‌انداز و سرمایه‌گذاری</span>
                      <span className="font-medium">−{formatCurrencyIRT(gap.breakdown.savings)}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      پس‌انداز نقدی و سرمایه‌گذاری‌هایی که در صورت نبود شما قابل استفاده هستند
                    </p>
                  </div>
                )}
                <div className="border-t border-border pt-2 font-bold">
                  <div className="flex justify-between">
                    <span>شکاف پوشش</span>
                    <span>{formatCurrencyIRT(gap.coverageGap)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    عدد باقیمانده — دقیقاً همان مبلغی که بیمه عمر باید تأمین کند
                  </p>
                </div>
              </div>
            </div>

            {/* هدف */}
            {lead.goalDescription && (
              <div className="mt-6">
                <h2 className="mb-2 text-sm font-bold text-primary-strong">هدف از بیمه عمر</h2>
                <p className="rounded-lg border bg-muted/30 p-3 text-sm leading-7">{lead.goalDescription}</p>
              </div>
            )}

            {/* توضیح فرمول */}
            <div className="mt-6 rounded-lg border bg-muted/30 p-4">
              <h2 className="mb-2 text-sm font-bold text-primary-strong">این عدد چطور به دست آمد؟</h2>
              <p className="text-xs leading-7 text-muted-foreground">
                فرمول: هزینه سالانه زندگی خانواده ضربدر ۱۰ سال (مدت وابستگی مالی) به‌علاوه سهم نگهداری وابستگان
                و بدهی‌های معوق، منهای پوشش بیمه عمر فعلی و پس‌انداز موجود.
                این برآورد صرفاً یک تخمین اولیه است و جایگزین مشاوره تخصصی نیست.
              </p>
              <p className="mt-2 text-[10px] text-muted-foreground/60">
                نسخه فرمول: {toPersianDigits(gap.meta.formulaVersion)}
              </p>
            </div>
          </>
        )}

        {!gap && (
          <div className="mt-6 rounded-lg border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
            اطلاعات کافی برای محاسبه شکاف پوشش موجود نیست.
          </div>
        )}

        {/* فوتر گزارش */}
        <div className="mt-8 border-t pt-4 text-center text-xs text-muted-foreground">
          <p>این گزارش جنبه اطلاعاتی دارد و تعهدی برای صدور بیمه‌نامه ایجاد نمی‌کند.</p>
          <p className="mt-1">تهیه‌شده توسط سیستم مشاوره بیمه عمر</p>
        </div>
      </div>
    </div>
  );
}
