import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthToken, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeIranianMobile } from "@/lib/phone";
import { generateUniqueReferralCode } from "@/lib/referral-codes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureAdmin(): Promise<boolean> {
  const token = await getAuthToken();
  if (!token) return false;
  return verifySession(token);
}

const createSchema = z.object({
  displayName: z.string().trim().min(1, "نام الزامی است").max(80, "نام حداکثر ۸۰ نویسه"),
  phone: z.string().trim().max(30).optional().nullable(),
});

export async function GET(): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const referrers = await prisma.referrer.findMany({
      include: {
        _count: { select: { clicks: true, leads: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      {
        referrers: referrers.map((r) => ({
          id: r.id,
          code: r.code,
          displayName: r.displayName,
          phone: r.phone,
          clicks: r._count.clicks,
          leads: r._count.leads,
          createdAt: r.createdAt.toISOString(),
        })),
      },
      { status: 200 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load referrers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }

  const phone = parsed.data.phone ? normalizeIranianMobile(parsed.data.phone) : null;
  if (parsed.data.phone && !phone) {
    return NextResponse.json(
      { error: "شماره موبایل معتبر نیست؛ باید با ۰۹ شروع شود" },
      { status: 400 },
    );
  }

  try {
    // یک شماره، یک لینک معرفی؛ ساخت دوباره لینک دوم نمی‌سازد
    if (phone) {
      const existing = await prisma.referrer.findFirst({ where: { phone } });
      if (existing) {
        return NextResponse.json(
          {
            referrer: {
              id: existing.id,
              code: existing.code,
              displayName: existing.displayName,
              phone: existing.phone,
              createdAt: existing.createdAt.toISOString(),
            },
            alreadyExisted: true,
          },
          { status: 200 },
        );
      }
    }

    const code = await generateUniqueReferralCode();
    const referrer = await prisma.referrer.create({
      data: { code, displayName: parsed.data.displayName, phone },
    });
    return NextResponse.json(
      {
        referrer: {
          id: referrer.id,
          code: referrer.code,
          displayName: referrer.displayName,
          phone: referrer.phone,
          createdAt: referrer.createdAt.toISOString(),
        },
        alreadyExisted: false,
      },
      { status: 201 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create referrer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  if (!(await ensureAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id query param is required" }, { status: 400 });
  }

  try {
    const existing = await prisma.referrer.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Referrer not found" }, { status: 404 });
    }
    await prisma.referrer.delete({ where: { id } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete referrer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
