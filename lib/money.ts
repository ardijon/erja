// مبالغ Lead در دیتابیس BigInt‌اند (تومان؛ از سقف int4 رد می‌شوند،
// مثلاً پوشش پیشنهادی ۶٫۱ میلیارد). در بقیه برنامه number می‌مانند:
// سقف ورودی‌ها ۱e12 است و خروجی ماشین‌حساب زیر ۱e14 می‌ماند، پس
// عدد صحیح در JS دقیق است. تبدیل فقط در مرز دیتابیس/JSON انجام می‌شود.

/** number ورودی (زاد/ماشین‌حساب) → مقدار قابل ذخیره در ستون BigInt */
export function moneyToDb(value: number | null | undefined): bigint | null {
  return value == null ? null : BigInt(Math.trunc(value));
}

/** مقدار BigInt دیتابیس → number برای نمایش/JSON (JSON.stringify روی bigint خطا می‌دهد) */
export function moneyFromDb(value: bigint | null | undefined): number | null {
  return value == null ? null : Number(value);
}

export const LEAD_MONEY_FIELDS = [
  "monthlyIncome",
  "debt",
  "estimatedCover",
  "currentCoverage",
  "savings",
  "annualExpenses",
] as const;

type MoneySerialized<T> = {
  [K in keyof T]: T[K] extends bigint | null ? number | null : T[K];
};

/** کپی سرنخ با مبالغ number، امن برای JSON و کامپوننت‌ها */
export function serializeLeadMoney<T extends Record<string, unknown>>(
  lead: T,
): MoneySerialized<T> {
  const out: Record<string, unknown> = { ...lead };
  for (const field of LEAD_MONEY_FIELDS) {
    if (typeof out[field] === "bigint") out[field] = Number(out[field]);
  }
  return out as MoneySerialized<T>;
}
