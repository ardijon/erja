import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthToken, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LEAD_STATUSES, normalizeStatus } from "@/lib/lead-status";
import { normalizeIranianMobile } from "@/lib/phone";
import { moneyToDb, serializeLeadMoney } from "@/lib/money";
import { generateUniqueReferralCode } from "@/lib/referral-codes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(1, "نام الزامی است").max(200).optional(),
  phone: z.string().trim().min(7, "شماره تماس کوتاه است").max(30).optional(),
  message: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  policyNumber: z.string().trim().max(50).nullable().optional(),
  monthlyIncome: z.number().int().min(0).max(1e12).nullable().optional(),
  dependents: z.number().int().min(0).max(20).nullable().optional(),
  debt: z.number().int().min(0).max(1e12).nullable().optional(),
  estimatedCover: z.number().int().min(0).max(1e12).nullable().optional(),
});

async function ensureAdmin(): Promise<boolean> {
  const token = await getAuthToken();
  if (!token) return false;
  return verifySession(token);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }

  const data = parsed.data;

  try {
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // وضعیت‌های قدیمی (contacted/closed) را به چرخه جدید نگاشت می‌کنیم
    const nextStatus: string = data.status ?? normalizeStatus(existing.status);
    const updateData: Record<string, unknown> = { ...data };
    // مبالغ در دیتابیس BigInt‌اند؛ ورودی JSON عدد است
    for (const field of ["monthlyIncome", "debt", "estimatedCover"] as const) {
      if (field in updateData) {
        updateData[field] = moneyToDb(data[field]);
      }
    }
    type ReferrerPrompt = { code: string; displayName: string; phone: string | null };
    let createdReferrer: ReferrerPrompt | null = null;
    let thankReferrer: ReferrerPrompt | null = null;
    const newlyConverted =
      nextStatus === "converted" && normalizeStatus(existing.status) !== "converted";

    if (nextStatus === "converted") {
      updateData.policyAt =
        existing.policyAt ?? (data.policyNumber !== undefined ? new Date() : existing.policyAt) ?? new Date();

      // مشتری بیمه‌شده حالا خودش می‌تواند معرف باشد؛ پروفایل معرف او جدا از
      // «معرفِ این سرنخ» است و انتساب سرنخ به معرف اصلی دست‌نخورده می‌ماند.
      const customerPhone =
        normalizeIranianMobile(data.phone ?? existing.phone) ?? (data.phone ?? existing.phone);
      let profile = await prisma.referrer.findUnique({
        where: { sourceLeadId: existing.id },
      });
      if (!profile && customerPhone) {
        profile = await prisma.referrer.findFirst({ where: { phone: customerPhone } });
      }
      if (!profile) {
        const code = await generateUniqueReferralCode();
        profile = await prisma.referrer.create({
          data: {
            code,
            displayName: data.name ?? existing.name,
            phone: customerPhone,
            sourceLeadId: existing.id,
          },
        });
      } else if (!profile.sourceLeadId || !profile.phone) {
        profile = await prisma.referrer.update({
          where: { id: profile.id },
          data: {
            sourceLeadId: profile.sourceLeadId ?? existing.id,
            phone: profile.phone ?? customerPhone,
          },
        });
      }
      createdReferrer = {
        code: profile.code,
        displayName: profile.displayName,
        phone: profile.phone,
      };

      // تشکر از معرف اصلی، بدون گفتن نام یا نتیجه مشاوره مشتری
      if (newlyConverted && existing.referrerId) {
        const referrer = await prisma.referrer.findUnique({
          where: { id: existing.referrerId },
        });
        if (referrer) {
          thankReferrer = {
            code: referrer.code,
            displayName: referrer.displayName,
            phone: referrer.phone,
          };
        }
      }
    } else {
      updateData.policyNumber = null;
      updateData.policyAt = null;
    }

    const updated = await prisma.lead.update({ where: { id }, data: updateData });
    return NextResponse.json(
      { success: true, lead: serializeLeadMoney(updated), createdReferrer, thankReferrer },
      { status: 200 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }
    await prisma.lead.delete({ where: { id } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete lead";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
