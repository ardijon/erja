import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAuthToken, verifySession } from "@/lib/auth";
import { DashboardClient } from "@/components/admin/DashboardClient";
import { LicenseStatusCard, type LicenseCardStatus } from "@/components/admin/LicenseStatusCard";
import { getLicenseStatus } from "@/lib/license";

export const metadata: Metadata = {
  title: "داشبورد مدیریت",
  description: "پنل مدیریت — معرف‌ها و سرنخ‌ها",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const token = await getAuthToken();
  const authed = token ? await verifySession(token) : false;

  if (!authed) {
    redirect("/admin/login");
  }

  const license = getLicenseStatus();
  const licenseStatus: LicenseCardStatus = !license.enforced
    ? { ok: true, enforced: false }
    : license.ok
      ? {
          ok: true,
          enforced: true,
          customer: license.customer,
          domain: license.domain,
          expiresAt: license.expiresAt.toISOString(),
          daysLeft: license.daysLeft,
        }
      : {
          ok: false,
          enforced: true,
          reason: license.reason,
          expiresAt: license.expiresAt?.toISOString(),
        };

  return (
    <>
      <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:pt-8">
        <LicenseStatusCard status={licenseStatus} />
      </div>
      <DashboardClient />
    </>
  );
}
