"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Home, IdCard, MessageCircle, Phone } from "lucide-react";

import { cn } from "@/lib/utils";

const HIDDEN_PREFIXES = ["/card", "/admin", "/r", "/ref"];

/** نوار ناوبری پایین موبایل — جای منوی همبرگری برای سه لینک. */
export function MobileBottomNav({
  phone,
  whatsappNumber,
  whatsappMessage,
}: {
  phone: string;
  whatsappNumber: string;
  whatsappMessage: string;
}) {
  const pathname = usePathname();
  if (pathname && HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return null;
  }
  const item = (href: string, label: string, Icon: typeof Home) => {
    const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px]",
          active ? "font-bold text-foreground" : "text-muted-foreground"
        )}
      >
        <Icon className="size-5" aria-hidden />
        {label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="ناوبری موبایل"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-end px-2 pt-1.5">
        {item("/", "خانه", Home)}
        {item("/card", "کارت دیجیتال", IdCard)}
        <a
          href={`tel:${phone.replace(/[^+\d]/g, "")}`}
          aria-label="تماس تلفنی"
          className="mx-1 -mt-6 flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/40"
        >
          <Phone className="size-5" aria-hidden />
        </a>
        {item("/faq", "پرسش‌ها", CircleHelp)}
        <a
          href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(whatsappMessage)}`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-1 flex-col items-center gap-0.5 py-1 text-[11px] text-muted-foreground"
        >
          <MessageCircle className="size-5" aria-hidden />
          واتساپ
        </a>
      </div>
    </nav>
  );
}
