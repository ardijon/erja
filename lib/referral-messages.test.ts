import { describe, expect, it } from "vitest";

import {
  buildForwardMessage,
  buildGentleFollowUpMessage,
  buildMessageToReferrer,
  buildRatingRequestMessage,
  buildThankReferrerMessage,
} from "./referral-messages";

const url = "https://example.ir/r/ABC234";

describe("متن‌های آماده معرفی به دوستان", () => {
  it("متن فوروارد از زبان معرف است و لینک دارد", () => {
    const text = buildForwardMessage({ agentName: "اردلان پیری", referralUrl: url });
    expect(text).toContain("من بیمه عمرم را با مشاوره اردلان پیری گرفتم");
    expect(text).toContain(url);
    expect(text).not.toContain("پاداش");
    expect(text).not.toContain("کمیسیون");
  });

  it("پیام نماینده به معرف، دستور ساده و متن آماده را جدا می‌کند", () => {
    const text = buildMessageToReferrer({
      referrerName: "علی",
      agentName: "اردلان پیری",
      referralUrl: url,
    });
    expect(text).toContain("سلام علی");
    expect(text).toContain("لازم نیست چیزی را توضیح دهید");
    expect(text).toContain("من بیمه عمرم را");
  });

  it("درخواست امتیاز، درخواست معرفی را هم‌زمان مطرح نمی‌کند", () => {
    const text = buildRatingRequestMessage({
      referrerName: "علی",
      ratingUrl: "https://example.ir/rate/token",
    });
    expect(text).toContain("/rate/token");
    expect(text).not.toContain("/r/");
    expect(text).not.toContain("معرفی");
  });

  it("تشکر و یادآوری، آمار یا نتیجه مشاوره کسی را لو نمی‌دهد", () => {
    const thank = buildThankReferrerMessage({ referrerName: "علی" });
    const follow = buildGentleFollowUpMessage({
      referrerName: "علی",
      agentName: "اردلان پیری",
      referralUrl: url,
    });
    for (const text of [thank, follow]) {
      expect(text).not.toMatch(/بیمه‌نامه صادر|درخواست مشاوره داشته|بازدید/);
    }
    expect(follow).toContain(url);
  });
});
