"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type FaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
};

interface FaqSectionProps {
  items: FaqItem[];
  title?: string;
}

export function FaqSection({ items, title = "پرسش‌های پرتکرار" }: FaqSectionProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="faq-section-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="faq-section-heading" className="text-lg font-bold">
          {title}
        </h2>
        <Link
          href="/faq"
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full px-2 py-1"
        >
          همه پرسش‌ها
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      </div>

      <Accordion type="single" collapsible className="w-full rounded-2xl border bg-card px-4">
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id} className="last:border-0">
            <AccordionTrigger className="text-start leading-6 text-sm">
              {item.question}
            </AccordionTrigger>
            <AccordionContent className="leading-8 text-sm text-foreground">
              {item.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

export default FaqSection;
