"use client";

import * as React from "react";
import Link from "next/link";
import { Info, MessageCircle, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FaqCategoryPicker } from "@/components/faq/FaqCategoryPicker";
import { FaqAccordion } from "@/components/faq/FaqAccordion";
import { faqItems, type FaqCategory } from "@/content/faq";
import { formatNumberFa } from "@/lib/format";

/** نرمال‌سازی برای جست‌وجو: ی/ک عربی و فاصله‌های اضافه. */
function normalize(text: string): string {
  return text
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function FaqClient({ whatsappHref }: { whatsappHref?: string }) {
  const [category, setCategory] = React.useState<FaqCategory>("همه");
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = normalize(query);
    return faqItems.filter((i) => {
      if (category !== "همه" && i.category !== category) return false;
      if (!q) return true;
      return normalize(`${i.question} ${i.answer}`).includes(q);
    });
  }, [category, query]);

  return (
    <div className="flex flex-col gap-4">
      {/* Persistent trust notice — پاسخ‌ها پیش‌نوشته نماینده‌اند، نه هوش مصنوعی */}
      <Card className="border-primary/15 bg-muted/60">
        <div className="flex items-start gap-3 px-4 py-3">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
            <Info className="size-4" aria-hidden />
          </span>
          <p className="text-sm leading-7">پاسخ‌ها توسط نماینده نوشته شده — بدون هوش مصنوعی</p>
        </div>
      </Card>

      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جست‌وجو در پرسش‌ها… مثلاً: ارزش بازخرید"
          aria-label="جست‌وجو در پرسش‌های پرتکرار"
          className="h-11 rounded-full ps-10 pe-10"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="پاک‌کردن جست‌وجو"
            className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <FaqCategoryPicker value={category} onChange={setCategory} />

      {query ? (
        <p className="text-xs text-muted-foreground" role="status">
          {formatNumberFa(filtered.length)} پرسش برای «{query}» پیدا شد.
        </p>
      ) : null}

      <FaqAccordion
        items={filtered}
        emptyTitle={query ? "پرسشی با این عبارت پیدا نشد" : undefined}
        emptyDescription={
          query
            ? "عبارت دیگری امتحان کنید یا مستقیم از نماینده بپرسید."
            : undefined
        }
      />

      <div className="relative overflow-hidden rounded-2xl bg-pine px-5 py-6 text-center text-pine-foreground">
        <h2 className="text-base font-bold">جوابم را نگرفتم</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-7 text-pine-foreground/80">
          پوشش لازم خانواده‌تان را در ۳۰ ثانیه حساب کنید یا مستقیم با نماینده صحبت کنید.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/#calculator">محاسبه پوشش من</Link>
          </Button>
          {whatsappHref ? (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-pine-foreground/30 bg-transparent text-pine-foreground hover:bg-pine-foreground/10 hover:text-pine-foreground"
            >
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden />
                پیام در واتساپ
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default FaqClient;
