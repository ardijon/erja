"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AdminNav } from "@/components/admin/AdminNav";
import { SealMark } from "@/components/shared/SealMark";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [logoutLoading, setLogoutLoading] = React.useState(false);

  async function onLogout() {
    setLogoutLoading(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pine shadow-sm">
            <SealMark className="size-7" />
          </span>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold leading-6">پنل مدیریت</h1>
            <Button variant="ghost" size="sm" asChild className="h-auto justify-start px-0 py-0 text-xs text-muted-foreground hover:bg-transparent hover:text-primary-strong">
              <Link href="/" aria-label="بازگشت به صفحه اصلی" title="بازگشت به صفحه اصلی">
                <ArrowRight className="size-3.5" aria-hidden />
                بازگشت به صفحه اصلی
              </Link>
            </Button>
          </div>
        </div>
        <Button variant="outline" size="sm" className="rounded-full" onClick={onLogout} disabled={logoutLoading}>
          <LogOut className="size-4" aria-hidden />
          {logoutLoading ? "در حال خروج..." : "خروج"}
        </Button>
      </div>
      <AdminNav />
      {children}
    </div>
  );
}

export default AdminShell;
