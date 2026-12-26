import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { normalizeIranianMobile } from "@/lib/phone";
import { cleanupIfNeeded, getClientIp, rateLimit } from "@/lib/rate-limit";
import { licenseBlockedReason } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(1, "نام الزامی است").max(80),
  phone: z.string().trim().min(7).max(30),
});

/**
 * بیمه‌شده خودش لینک معرفی می‌خواهد. لینک خودکار ساخته نمی‌شود؛
 * درخواست در داشبورد نماینده می‌نشیند تا او تأیید کند و پیام آماده را بفرستد.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (licenseBlockedReason()) {
    return NextResponse.json({ error: "license-blocked" }, { status: 403 });
  }
  cleanupIfNeeded();
  const ip = getClientIp(request);
  if (!rateLimit(`referral-request:${ip}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "درخواست‌های شما زیاد است، لطفاً بعداً تلاش کنید" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "نام و شماره موبایل را کامل وارد کنید" }, { status: 400 });
  }

  const phone = normalizeIranianMobile(parsed.data.phone);
  if (!phone) {
    return NextResponse.json(
      { error: "شماره موبایل معتبر نیست؛ باید با ۰۹ شروع شود" },
      { status: 400 },
    );
  }

  try {
    const existing = await prisma.referralRequest.findFirst({
      where: { phone, status: "pending" },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ success: true, alreadyRequested: true }, { status: 200 });
    }

    await prisma.referralRequest.create({
      data: { name: parsed.data.name, phone },
    });
    return NextResponse.json({ success: true, alreadyRequested: false }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create referral request";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
