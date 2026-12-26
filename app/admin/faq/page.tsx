import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MessageCircleQuestionMark } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { FaqManager } from "@/components/admin/FaqManager";
import { getAuthToken, verifySession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مدیریت پرسش‌های پرتکرار",
};

export default async function AdminFaqPage() {
  const token = await getAuthToken();
  if (!token || !(await verifySession(token))) {
    redirect("/admin/login");
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-full bg-pine text-primary">
              <MessageCircleQuestionMark className="size-4.5" aria-hidden />
            </span>
            پرسش‌های پرتکرار
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            سوالات و جواب‌هایی که در صفحه اصلی نمایش داده می‌شوند را اینجا مدیریت کنید.
          </p>
        </div>
        <FaqManager />
      </div>
    </AdminShell>
  );
}
