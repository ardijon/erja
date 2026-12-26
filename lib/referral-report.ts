/**
 * یادآور گفت‌وگوی دوباره با معرف.
 * آمار کلیک/سرنخ/بیمه‌نامه هرگز برای معرف فرستاده نمی‌شود؛ متن‌ها در referral-messages هستند.
 */

/** آیا معرف «بی‌فعالیت» است؟ (سرنخی در N روز اخیر نداشته، یا اصلاً سرنخ ندارد) */
export function isInactiveReferrer(
  createdAt: Date | string,
  lastLeadAt: Date | string | null,
  now: Date = new Date(),
  inactiveDays: number = 30,
): boolean {
  const created = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const cutoff = now.getTime() - inactiveDays * 24 * 60 * 60 * 1000;
  if (lastLeadAt === null || lastLeadAt === undefined) {
    return created.getTime() < cutoff;
  }
  const last = typeof lastLeadAt === "string" ? new Date(lastLeadAt) : lastLeadAt;
  return last.getTime() < cutoff;
}

/** چقدر از آخرین سرنخ گذشته؟ — برای متن یادآور */
export function daysSince(date: Date | string, now: Date = new Date()): number {
  const d = typeof date === "string" ? new Date(date) : date;
  return Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
}
