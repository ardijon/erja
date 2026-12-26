import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthToken, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateUniqueReferralCode } from "@/lib/referral-codes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  id: z.string().trim().min(1),
  action: z.enum(["approve", "reject"]),
});

async function ensureAdmin(): Promise<boolean> {
  const token = await getAuthToken();
  if (!token) return false;
  return verifySession(token);
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const linkRequest = await prisma.referralRequest.findUnique({
      where: { id: parsed.data.id },
    });
    if (!linkRequest) {
      return NextResponse.json({ error: "Referral request not found" }, { status: 404 });
    }
    if (linkRequest.status !== "pending") {
      return NextResponse.json({ error: "این درخواست قبلاً بررسی شده است" }, { status: 409 });
    }

    if (parsed.data.action === "reject") {
      await prisma.referralRequest.update({
        where: { id: linkRequest.id },
        data: { status: "rejected" },
      });
      return NextResponse.json({ success: true, referrer: null }, { status: 200 });
    }

    // اگر همین شماره قبلاً معرف شده، همان لینک قبلی استفاده می‌شود؛ لینک دوم ساخته نمی‌شود
    let referrer = await prisma.referrer.findFirst({
      where: { phone: linkRequest.phone },
    });
    if (!referrer) {
      const code = await generateUniqueReferralCode();
      referrer = await prisma.referrer.create({
        data: { code, displayName: linkRequest.name, phone: linkRequest.phone },
      });
    }

    await prisma.referralRequest.update({
      where: { id: linkRequest.id },
      data: { status: "approved", referrerId: referrer.id },
    });

    return NextResponse.json(
      {
        success: true,
        referrer: {
          id: referrer.id,
          code: referrer.code,
          displayName: referrer.displayName,
          phone: referrer.phone,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to review referral request";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
