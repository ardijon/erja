/**
 * پرونده کامل مشتری جدید — روی سیستم فروشنده اجرا می‌شود، خروجی را در .env استقرار مشتری (docker compose) می‌گذارید.
 * هیچ فایلی نوشته نمی‌شود؛ رمزها فقط یک‌بار چاپ می‌شوند.
 *
 * Usage:
 *   SELLER_LICENSING_SECRET=... node scripts/new-customer.mjs \
 *     --domain moshaver-ahmadi.ir --customer "احمدی" --days 365 [--whatsapp 98912...]
 */
import crypto from "node:crypto";
import { createRequire } from "node:module";

import { arg, makeLicenseKey, normalizeDomain } from "./make-license.mjs";

const require = createRequire(import.meta.url);

async function main() {
  const domainRaw = arg("domain");
  const customer = arg("customer");
  const days = Number(arg("days") ?? 365);
  const secret = process.env.SELLER_LICENSING_SECRET;
  if (!domainRaw || !customer) {
    throw new Error('Usage: --domain <d> --customer "<name>" [--days 365] [--whatsapp 989..]');
  }
  if (!secret || secret.length < 32) {
    throw new Error("SELLER_LICENSING_SECRET (32+ chars) is required in your environment");
  }
  const domain = normalizeDomain(domainRaw);
  if (!domain) throw new Error("invalid domain");

  const bcrypt = require("bcryptjs");
  const adminPassword = crypto.randomBytes(12).toString("base64url");
  const adminHash = (await bcrypt.hash(adminPassword, 10)).replace(/\$/g, "\\$");
  const sessionSecret = crypto.randomBytes(32).toString("hex");
  const licenseKey = makeLicenseKey({ customer, domain, days, secret });
  const exp = new Date(Date.now() + Math.floor(days) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const whatsapp = arg("whatsapp")?.trim() || "989123456789";

  console.log("# ============ env استقرار مشتری (.env کنار docker-compose.yml) ============");
  console.log(`SITE_DOMAIN="${domain}"`);
  console.log(`DATABASE_URL="postgresql://erja:CHANGE_ME@db:5432/erja?schema=public"`);
  console.log(`ADMIN_PASSWORD_HASH="${adminHash}"`);
  console.log(`WHATSAPP_NUMBER="${whatsapp}"`);
  console.log(`SESSION_SECRET="${sessionSecret}"`);
  console.log(`LICENSE_ENFORCE="1"`);
  console.log(`LICENSE_KEY="${licenseKey}"`);
  // بررسی امضا روی سرور مشتری به همین راز نیاز دارد (بازدارنده است، نه DRM قوی)
  console.log(`LICENSING_SECRET="${secret}"`);
  console.log("# =====================================================================");
  console.log("# اجرا: docker compose up -d --build  (Volumeها: pgdata و app-uploads خودکار ساخته می‌شوند)");
  console.log(`# ورود ادمین: نام کاربری admin — رمز یک‌بارمصرف: ${adminPassword}`);
  console.log(`# مشتری: ${customer} — انقضای لایسنس: ${exp}`);
  console.log("# ⚠ سکرت فروشنده و این رمز را جایی امن نگه دارید؛ هش به‌تنهایی برای بازیابی رمز کافی نیست.");
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(2);
});
