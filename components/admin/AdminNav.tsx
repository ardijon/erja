"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, LayoutTemplate, MessageCircleQuestionMark, PlugZap, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  tab: "overview" | "content" | "settings" | "faq";
  icon: LucideIcon;
};

const ITEMS: NavItem[] = [
  { href: "/admin/dashboard", label: "مرور", tab: "overview", icon: LayoutDashboard },
  { href: "/admin/dashboard?tab=content", label: "محتوای صفحه اصلی", tab: "content", icon: LayoutTemplate },
  { href: "/admin/faq", label: "پرسش‌های پرتکرار", tab: "faq", icon: MessageCircleQuestionMark },
  { href: "/admin/settings", label: "تنظیمات اتصال", tab: "settings", icon: PlugZap },
];

function isActive(pathname: string | null, searchParams: URLSearchParams | null, item: NavItem) {
  if (!pathname) return false;
  if (item.tab === "settings") {
    return pathname === "/admin/settings" || pathname.startsWith("/admin/settings/");
  }
  if (item.tab === "faq") {
    return pathname === "/admin/faq" || pathname.startsWith("/admin/faq/");
  }
  if (item.tab === "content") {
    return pathname === "/admin/dashboard" && searchParams?.get("tab") === "content";
  }
  return pathname === "/admin/dashboard" && (!searchParams?.get("tab") || searchParams?.get("tab") === "overview");
}

export function AdminNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <nav
      className="flex gap-1 overflow-x-auto rounded-full border bg-muted/60 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="ناوبری پنل مدیریت"
      role="tablist"
    >
      {ITEMS.map((item) => {
        const active = isActive(pathname, searchParams, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            role="tab"
            aria-selected={active}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-pine text-pine-foreground shadow-sm dark:bg-primary dark:text-primary-foreground"
                : "text-muted-foreground hover:bg-card hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4", active && "text-primary dark:text-primary-foreground")} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default AdminNav;
