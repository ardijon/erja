import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAuthToken, verifySession } from "@/lib/auth";
import { PlugZap } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { MessagingSettingsForm } from "@/components/admin/MessagingSettingsForm";

export const metadata: Metadata = {
  title: "تنظیمات اتصال — پنل مدیریت",
  description: "تنظیمات پیام‌رسان‌ها: واتساپ و تلگرام",
};

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const token = await getAuthToken();
  const authed = token ? await verifySession(token) : false;
  if (!authed) redirect("/admin/login");
  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <span className="flex size-9 items-center justify-center rounded-full bg-pine text-primary">
              <PlugZap className="size-4.5" aria-hidden />
            </span>
            تنظیمات اتصال
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            شماره و نام کاربری پیام‌رسان‌ها و پیام پیش‌فرض هر دکمه تماس را اینجا تنظیم کنید.
          </p>
        </div>
        <MessagingSettingsForm />
      </div>
    </AdminShell>
  );
}
