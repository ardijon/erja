import { describe, expect, it } from "vitest";

import { daysSince, isInactiveReferrer } from "./referral-report";

describe("isInactiveReferrer (تست جدولی)", () => {
  const now = new Date("2026-09-02T12:00:00Z");

  it.each([
    ["سرنخ ۱۰ روز پیش → فعال", "2026-08-20T00:00:00Z", "2026-01-01T00:00:00Z", false],
    ["سرنخ ۳۵ روز پیش → بی‌فعال", "2026-07-20T00:00:00Z", "2026-01-01T00:00:00Z", true],
    ["بدون سرنخ ولی تازه‌ساخت → فعال", null, "2026-08-25T00:00:00Z", false],
    ["بدون سرنخ و قدیمی‌تر از ۳۰ روز → بی‌فعال", null, "2026-07-01T00:00:00Z", true],
  ])("%s", (_t, lastLeadAt, createdAt, expected) => {
    expect(
      isInactiveReferrer(createdAt as string, lastLeadAt as string | null, now, 30),
    ).toBe(expected);
  });
});

describe("daysSince", () => {
  it("فاصله روز کامل محاسبه می‌شود", () => {
    expect(daysSince("2026-08-03T12:00:00Z", new Date("2026-09-02T12:00:00Z"))).toBe(30);
  });
});
