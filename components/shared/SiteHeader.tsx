"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { cn } from "@/lib/utils";

const HIDDEN_PREFIXES = ["/card", "/admin", "/r", "/ref"];

const NAV_ITEMS = [
  { href: "/", label: "خانه" },
  { href: "/card", label: "کارت دیجیتال" },
  { href: "/faq", label: "پرسش‌های پرتکرار" },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function SiteHeader({ siteName }: { siteName?: string }) {
  const pathname = usePathname();

  const hidden = React.useMemo(() => {
    if (!pathname) return false;
    return HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  }, [pathname]);


  if (hidden) return null;

  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-background/80 border-b">
      <div className="mx-auto max-w-4xl flex items-center justify-between px-4 h-14 gap-2">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-sm sm:text-base shrink-0">
            {siteName ?? "خانه"}
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="ناوبری اصلی">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-secondary text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild className="rounded-full px-5">
            <Link href="/#calculator">مشاوره رایگان</Link>
          </Button>
        </div>
      </div>

    </header>
  );
}

export default SiteHeader;
