/**
 * سازنده کلید لایسنس دامنه‌دار — فقط روی سیستم فروشنده اجرا می‌شود.
 * سکرت (LICENSING_SECRET) هرگز به مشتری داده نمی‌شود؛ فقط کلید نهایی.
 *
 * Usage:
 *   node scripts/make-license.mjs --domain example.ir --customer "نام مشتری" --days 365 
 *   # یا: SELLER_LICENSING_SECRET=... node scripts/make-license.mjs --domain ... --customer ... --days ...
 */
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

export function normalizeDomain(raw) {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .replace(/:\d+$/, "");
}

export function makeLicenseKey({ customer, domain, days, secret, issuedAt }) {
  const now = issuedAt ?? Date.now();
  const payload = {
    c: String(customer ?? "").trim(),
    d: normalizeDomain(domain),
    exp: now + Math.max(1, Math.floor(Number(days))) * 24 * 60 * 60 * 1000,
    iat: now,
  };
  if (!payload.c) throw new Error("customer is required");
  if (!payload.d) throw new Error("domain is required");
  if (!secret || secret.length < 32) throw new Error("secret must be at least 32 chars");
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const domain = arg("domain");
    const customer = arg("customer");
    const days = Number(arg("days") ?? 365);
    const secret = process.env.SELLER_LICENSING_SECRET ?? process.env.LICENSING_SECRET;
    if (!domain || !customer) throw new Error("Usage: --domain <d> --customer \"<name>\" [--days 365] ");
    if (!Number.isFinite(days) || days < 1 || days > 3650) throw new Error("days must be 1..3650");

    const key = makeLicenseKey({ customer, domain, days, secret });
    const exp = new Date(Date.now() + Math.floor(days) * 24 * 60 * 60 * 1000);
    console.log(`LICENSE_KEY="${key}"`);
    console.log(`# customer=${customer} domain=${normalizeDomain(domain)} expires=${exp.toISOString().slice(0, 10)}`);
    console.log("# این کلید را در env استقرار مشتری بگذارید (LICENSE_KEY) + LICENSE_ENFORCE=1");
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
}
