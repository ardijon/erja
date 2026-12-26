import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    NODE_ENV: "test",
    SESSION_SECRET: "test-secret-test-secret-test-secret-123",
    DATABASE_URL: "file:./test.db",
    ADMIN_PASSWORD_HASH: "x",
    WHATSAPP_NUMBER: "989123456789",
    SITE_DOMAIN: "moshaver-ahmadi.ir",
    LICENSING_SECRET: "seller-secret-seller-secret-seller-12",
    LICENSE_KEY: undefined,
    LICENSE_ENFORCE: undefined,
    LICENSE_SUPPORT_URL: undefined,
  },
}));

import {
  getLicenseStatus,
  licenseReasonFa,
  makeLicenseKey,
  normalizeDomain,
  verifyLicenseKey,
} from "./license";

const SECRET = "seller-secret-seller-secret-seller-12";
const DOMAIN = "moshaver-ahmadi.ir";
const NOW = new Date("2026-09-06T00:00:00Z").getTime();

function validKey(opts?: { domain?: string; days?: number; now?: number; secret?: string }) {
  return makeLicenseKey({
    customer: "احمدی",
    domain: opts?.domain ?? DOMAIN,
    days: opts?.days ?? 365,
    secret: opts?.secret ?? SECRET,
    issuedAt: opts?.now ?? NOW,
  });
}

describe("normalizeDomain", () => {
  it("پروتکل، مسیر و حروف بزرگ را تمیز می‌کند", () => {
    expect(normalizeDomain("https://Moshaver-Ahmadi.IR/path?q=1")).toBe("moshaver-ahmadi.ir");
  });
});

describe("makeLicenseKey / verifyLicenseKey", () => {
  it("کلید معتبر برای دامنه خودش → ok", () => {
    const res = verifyLicenseKey({ key: validKey(), secret: SECRET, siteDomain: DOMAIN, now: NOW });
    expect(res.ok).toBe(true);
    if (res.ok && res.enforced) {
      expect(res.customer).toBe("احمدی");
      expect(res.daysLeft).toBe(365);
    }
  });

  it("www.abc.ir و abc.ir یکی حساب می‌شوند", () => {
    const res = verifyLicenseKey({
      key: validKey({ domain: "www.moshaver-ahmadi.ir" }),
      secret: SECRET,
      siteDomain: DOMAIN,
      now: NOW,
    });
    expect(res.ok).toBe(true);
  });

  it("دامنه دیگر → domain-mismatch", () => {
    const res = verifyLicenseKey({ key: validKey(), secret: SECRET, siteDomain: "other.ir", now: NOW });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("domain-mismatch");
  });

  it("دستکاری payload → bad-signature", () => {
    const evil = { c: "هکر", d: DOMAIN, exp: NOW + 999_000_000_000, iat: NOW };
    const evilBody = Buffer.from(JSON.stringify(evil), "utf8").toString("base64url");
    const tampered = `${evilBody}.${validKey().split(".")[1]}`;
    const res = verifyLicenseKey({ key: tampered, secret: SECRET, siteDomain: DOMAIN, now: NOW });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("bad-signature");
  });

  it("سکرت اشتباه → bad-signature", () => {
    const res = verifyLicenseKey({ key: validKey(), secret: "wrong-secret-00000000000000000000", siteDomain: DOMAIN, now: NOW });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("bad-signature");
  });

  it("تاریخ گذشته → expired", () => {
    const key = validKey({ days: 30 });
    const res = verifyLicenseKey({
      key,
      secret: SECRET,
      siteDomain: DOMAIN,
      now: NOW + 31 * 24 * 60 * 60 * 1000,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("expired");
      expect(res.expiresAt).toBeInstanceOf(Date);
    }
  });

  it("کلید خالی → missing و قالب خراب → malformed", () => {
    expect(verifyLicenseKey({ key: "", secret: SECRET, siteDomain: DOMAIN, now: NOW })).toMatchObject({
      ok: false,
      reason: "missing",
    });
    expect(verifyLicenseKey({ key: "no-dot-here", secret: SECRET, siteDomain: DOMAIN, now: NOW })).toMatchObject({
      ok: false,
      reason: "malformed",
    });
  });

  it("پیام فارسی برای هر دلیل وجود دارد", () => {
    for (const r of ["missing", "malformed", "bad-signature", "domain-mismatch", "expired", "no-secret"] as const) {
      expect(licenseReasonFa(r).length).toBeGreaterThan(5);
    }
  });
});

describe("getLicenseStatus", () => {
  it("بدون LICENSE_ENFORCE → باز (حالت توسعه)", () => {
    expect(getLicenseStatus()).toEqual({ ok: true, enforced: false });
  });
});
