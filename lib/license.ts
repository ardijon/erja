import crypto from "node:crypto";

import { env } from "./env";

// ---------------------------------------------------------------------------
// لایسنس دامنه‌دار آفلاین (مدل فروش کامل / نصب روی سرور مشتری).
// فرمت کلید: base64url(payload).base64url(hmac-sha256)
// که hmac روی بخش اول با LICENSING_SECRET فروشنده حساب می‌شود.
// payload: { c: نام مشتری، d: دامنه مجاز، exp: انقضا (ms)، iat: صدور (ms) }
//
// - بدون اینترنت کار می‌کند (مهم برای سرورهای ایران)
// - کپی فایل‌ها روی دامنه دیگر جواب نمی‌دهد (domain-mismatch)
// - دستکاری فایل امضا را خراب می‌کند (bad-signature)
// - با LICENSE_ENFORCE=1 فعال می‌شود؛ پیش‌فرض (توسعه/تست) باز است
//
// ⚠ محدودیت امنیتی صادقانه: برای بررسی امضا، LICENSING_SECRET باید روی
// سرور مشتری هم باشد؛ پس مشتری فنی می‌تواند کلید جعلی بسازد. این لایسنس
// بازدارنده و یادآور تمدید است، نه DRM قوی. راز را هرگز در مخزن/ایمیج
// عمومی نگذارید و برای هر مشتری جدا نگه دارید.
// ---------------------------------------------------------------------------

export type LicenseFailReason =
  | "missing"
  | "malformed"
  | "bad-signature"
  | "domain-mismatch"
  | "expired"
  | "no-secret";

export type LicenseStatus =
  | { ok: true; enforced: true; customer: string; domain: string; expiresAt: Date; daysLeft: number }
  | { ok: false; enforced: true; reason: LicenseFailReason; expiresAt?: Date }
  | { ok: true; enforced: false };

export interface LicensePayload {
  c: string;
  d: string;
  exp: number;
  iat: number;
}

export function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/:\d+$/, "");
}

function sameDomain(a: string, b: string): boolean {
  const x = normalizeDomain(a);
  const y = normalizeDomain(b);
  if (!x || !y) return false;
  if (x === y) return true;
  // www.abc.ir و abc.ir یکی حساب می‌شوند
  return x.replace(/^www\./, "") === y.replace(/^www\./, "");
}

function b64urlEncode(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
}

function b64urlDecode<T>(s: string): T {
  return JSON.parse(Buffer.from(s, "base64url").toString("utf8")) as T;
}

/** ساخت کلید لایسنس — فقط روی سیستم فروشنده اجرا می‌شود. */
export function makeLicenseKey(args: {
  customer: string;
  domain: string;
  days: number;
  secret: string;
  issuedAt?: number;
}): string {
  const now = args.issuedAt ?? Date.now();
  const payload: LicensePayload = {
    c: args.customer.trim(),
    d: normalizeDomain(args.domain),
    exp: now + Math.max(1, Math.floor(args.days)) * 24 * 60 * 60 * 1000,
    iat: now,
  };
  if (!payload.c) throw new Error("customer is required");
  if (!payload.d) throw new Error("domain is required");
  const body = b64urlEncode(payload);
  const sig = crypto.createHmac("sha256", args.secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  try {
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** بررسی کلید برای دامنه فعلی — خالص و تست‌پذیر (ورودی‌ها آرگومان‌اند، نه env). */
export function verifyLicenseKey(args: {
  key: string | null | undefined;
  secret: string | null | undefined;
  siteDomain: string;
  now?: number;
}): Exclude<LicenseStatus, { enforced: false }> {
  const now = args.now ?? Date.now();
  if (!args.key?.trim()) return { ok: false, enforced: true, reason: "missing" };
  if (!args.secret) return { ok: false, enforced: true, reason: "no-secret" };

  const parts = args.key.trim().split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, enforced: true, reason: "malformed" };
  }
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", args.secret).update(body).digest("base64url");
  if (!timingSafeEqualStr(sig, expected)) {
    return { ok: false, enforced: true, reason: "bad-signature" };
  }

  let payload: LicensePayload;
  try {
    payload = b64urlDecode<LicensePayload>(body);
  } catch {
    return { ok: false, enforced: true, reason: "malformed" };
  }
  if (
    typeof payload !== "object" || !payload ||
    typeof payload.d !== "string" || typeof payload.exp !== "number"
  ) {
    return { ok: false, enforced: true, reason: "malformed" };
  }

  if (!sameDomain(payload.d, args.siteDomain)) {
    return { ok: false, enforced: true, reason: "domain-mismatch" };
  }
  if (payload.exp <= now) {
    return {
      ok: false,
      enforced: true,
      reason: "expired",
      expiresAt: new Date(payload.exp),
    };
  }

  const expiresAt = new Date(payload.exp);
  return {
    ok: true,
    enforced: true,
    customer: typeof payload.c === "string" ? payload.c : "",
    domain: payload.d,
    expiresAt,
    daysLeft: Math.max(0, Math.ceil((payload.exp - now) / (24 * 60 * 60 * 1000))),
  };
}

/** وضعیت لایسنس استقرار جاری — فقط سمت سرور صدا بزنید. */
export function getLicenseStatus(): LicenseStatus {
  if (env.LICENSE_ENFORCE !== "1") return { ok: true, enforced: false };
  return verifyLicenseKey({
    key: env.LICENSE_KEY,
    secret: env.LICENSING_SECRET,
    siteDomain: env.SITE_DOMAIN,
  });
}

export function licenseReasonFa(reason: LicenseFailReason): string {
  switch (reason) {
    case "missing":
      return "کلید لایسنس تنظیم نشده است. با پشتیبانی تماس بگیرید.";
    case "malformed":
      return "قالب کلید لایسنس معتبر نیست. با پشتیبانی تماس بگیرید.";
    case "bad-signature":
      return "امضای لایسنس معتبر نیست (فایل دستکاری شده). با پشتیبانی تماس بگیرید.";
    case "domain-mismatch":
      return "این لایسنس برای دامنه دیگری صادر شده است. با پشتیبانی تماس بگیرید.";
    case "expired":
      return "مدت لایسنس به پایان رسیده است. برای تمدید با پشتیبانی تماس بگیرید.";
    case "no-secret":
      return "پیکربندی لایسنس در سرور ناقص است. با پشتیبانی تماس بگیرید.";
  }
}

/** اگر لایسنس فعال و نامعتبر است، دلیل انسداد؛ وگرنه null. */
export function licenseBlockedReason(): LicenseFailReason | null {
  const status = getLicenseStatus();
  return status.enforced && !status.ok ? status.reason : null;
}
