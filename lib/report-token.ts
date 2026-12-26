import crypto from "node:crypto";

import { env } from "./env";

// گزارش شکاف پوشش اطلاعات مالی مشتری را نشان می‌دهد؛ لینک آن فقط با توکن
// امضاشده (HMAC با SESSION_SECRET) باز می‌شود تا صرف دانستن شناسه سرنخ کافی نباشد.
// توکن به شناسه سرنخ گره خورده و برای سرنخ دیگر معتبر نیست.

function sign(leadId: string): string {
  return crypto
    .createHmac("sha256", env.SESSION_SECRET)
    .update(`gap-report:${leadId}`)
    .digest("hex");
}

export function makeReportToken(leadId: string): string {
  return sign(leadId);
}

export function reportPath(leadId: string): string {
  return `/report/${leadId}?token=${makeReportToken(leadId)}`;
}

export function verifyReportToken(
  leadId: string,
  token: string | null | undefined,
): boolean {
  if (!token) return false;
  const expected = Buffer.from(sign(leadId), "utf8");
  const provided = Buffer.from(token.trim(), "utf8");
  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(expected, provided);
}
