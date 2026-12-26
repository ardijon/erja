import { NextResponse } from "next/server";

import { clearReferralCookie } from "@/lib/referral";
import { licenseBlockedReason } from "@/lib/license";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** مهمان خودش معرفی را حذف می‌کند؛ هیچ داده‌ای از او خوانده یا ثبت نمی‌شود. */
export async function POST(): Promise<NextResponse> {
  if (licenseBlockedReason()) {
    return NextResponse.json({ error: "license-blocked" }, { status: 403 });
  }
  const response = NextResponse.json({ success: true }, { status: 200 });
  clearReferralCookie(response);
  return response;
}
