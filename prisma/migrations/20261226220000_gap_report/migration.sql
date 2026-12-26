-- گزارش شکاف پوشش: فیلدهای کشف نیاز روی سرنخ
-- مبالغ تومان‌اند و از سقف int4 (حدود ۲٫۱۴۷ میلیارد) رد می‌شوند؛ همه BIGINT.
ALTER TABLE "Lead" ADD COLUMN "currentCoverage" BIGINT;
ALTER TABLE "Lead" ADD COLUMN "savings" BIGINT;
ALTER TABLE "Lead" ADD COLUMN "annualExpenses" BIGINT;
ALTER TABLE "Lead" ADD COLUMN "goalDescription" TEXT;
ALTER TABLE "Lead" ALTER COLUMN "monthlyIncome" TYPE BIGINT;
ALTER TABLE "Lead" ALTER COLUMN "debt" TYPE BIGINT;
ALTER TABLE "Lead" ALTER COLUMN "estimatedCover" TYPE BIGINT;
