import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { Calculator, Phone, Star, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { QrBlock } from "@/components/card/QrBlock";
import { ShareCardButton } from "@/components/card/ShareCardButton";
import {
  WhatsAppIcon,
  TelegramIcon,
  EitaaIcon,
  RubikaIcon,
} from "@/components/shared/CustomIcons";
import { SealMark } from "@/components/shared/SealMark";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatNumberFa, toPersianDigits } from "@/lib/format";
import { env } from "@/lib/env";
import {
  getSiteContent,
  buildTelegramUrl,
  buildEitaaUrl,
  buildRubikaUrl,
} from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  return {
    title: `کارت دیجیتال — ${content.name}`,
    description: content.shortBio,
  };
}

async function getCardUrl(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (env.NODE_ENV === "production" ? "https" : "http");
    if (host) return `${proto}://${host}/card`;
  } catch {
    // ignore
  }
  const envDomain = env.SITE_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (envDomain) {
    const proto = env.NODE_ENV === "production" ? "https" : "http";
    const base = env.SITE_DOMAIN.startsWith("http") ? env.SITE_DOMAIN.replace(/\/$/, "") : `${proto}://${envDomain}`;
    return `${base}/card`;
  }
  const content = await getSiteContent();
  const base = content.website.replace(/\/$/, "");
  return `${base}/card`;
}

export default async function CardPage() {
  const cardUrl = await getCardUrl();
  const content = await getSiteContent();
  const hasRealPhoto = content.photo && !content.photo.includes("profile-placeholder");

  const channels = [
    {
      key: "call",
      label: "تماس تلفنی",
      href: `tel:${content.phone.replace(/[^+\d]/g, "")}`,
      icon: <Phone className="size-6" aria-hidden />,
      external: false,
    },
    {
      key: "whatsapp",
      label: "پیام در واتساپ",
      href: buildWhatsAppUrl(content.whatsapp.number, content.whatsapp.openerMessage),
      icon: <WhatsAppIcon className="size-6" />,
      external: true,
    },
    ...(content.telegram.username
      ? [
          {
            key: "telegram",
            label: "پیام در تلگرام",
            href: buildTelegramUrl(content.telegram.username, content.telegram.message),
            icon: <TelegramIcon className="size-6" />,
            external: true,
          },
        ]
      : []),
    ...(content.eitaa.username
      ? [
          {
            key: "eitaa",
            label: "پیام در ایتا",
            href: buildEitaaUrl(content.eitaa.username, content.eitaa.message),
            icon: <EitaaIcon className="size-6" />,
            external: true,
          },
        ]
      : []),
    ...(content.rubika.username
      ? [
          {
            key: "rubika",
            label: "پیام در روبیکا",
            href: buildRubikaUrl(content.rubika.username, content.rubika.message),
            icon: <RubikaIcon className="size-6" />,
            external: true,
          },
        ]
      : []),
  ];

  const stats = [
    { value: `${formatNumberFa(content.insuredCount)}+`, label: "بیمه‌شده" },
    { value: formatNumberFa(content.yearsExperience), label: "سال سابقه" },
    {
      value: toPersianDigits(content.satisfactionScore.toFixed(1)).replace(".", "٫"),
      label: "رضایت از ۵",
    },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-md flex-col items-center justify-center px-4 py-8">
      <div className="relative w-full overflow-hidden rounded-3xl bg-pine px-6 py-8 text-center text-pine-foreground shadow-[0_24px_48px_-24px_rgb(12_29_23/0.55)]">
        <SealMark className="pointer-events-none absolute -top-10 -start-10 size-44 opacity-[0.07]" />
        <SealMark className="pointer-events-none absolute -bottom-12 -end-12 size-52 opacity-[0.05]" />

        <div className="relative flex flex-col items-center gap-5">
          {hasRealPhoto ? (
            <div className="size-32 overflow-hidden rounded-full ring-2 ring-primary ring-offset-4 ring-offset-pine sm:size-36">
              <Image
                src={content.photo}
                alt={`عکس ${content.name}`}
                width={144}
                height={144}
                priority
                sizes="144px"
                className="size-32 object-cover sm:size-36"
              />
            </div>
          ) : (
            <div className="flex size-32 items-center justify-center rounded-full bg-pine-foreground/10 ring-2 ring-primary ring-offset-4 ring-offset-pine sm:size-36">
              <SealMark className="size-20 opacity-80" />
            </div>
          )}

          <div className="flex flex-col items-center gap-1.5">
            <h1 className="text-2xl font-bold sm:text-3xl">{content.name}</h1>
            <p className="text-sm font-medium text-primary">{content.title}</p>
            {content.shortBio ? (
              <p className="max-w-xs text-sm leading-7 text-pine-foreground/80">
                {content.shortBio}
              </p>
            ) : null}
          </div>

          <div className="grid w-full grid-cols-3 rounded-2xl bg-pine-foreground/[0.06] py-3">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-0.5 px-2">
                <span className="tnum flex items-center gap-1 text-lg font-bold text-primary">
                  {s.label === "رضایت از ۵" ? (
                    <Star className="size-4 fill-current" aria-hidden />
                  ) : null}
                  {s.value}
                </span>
                <span className="text-xs text-pine-foreground/70">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-3" role="group" aria-label="راه‌های تماس">
            {channels.map((c) => (
              <a
                key={c.key}
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                aria-label={c.label}
                title={c.label}
                className="flex size-12 items-center justify-center rounded-full bg-pine-foreground/10 text-pine-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {c.icon}
              </a>
            ))}
          </div>

          {/* بخش اقدام کارت: دکمه اصلی + دو کاشی هم‌اندازه */}
          <div className="flex w-full flex-col gap-3">
            <Button
              asChild
              size="lg"
              className="w-full rounded-2xl py-6 text-base font-bold shadow-lg shadow-primary/25 transition-transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
            >
              <a href="/api/vcard" download aria-label="افزودن به مخاطبین">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/20">
                  <UserPlus className="size-5" aria-hidden />
                </span>
                افزودن به مخاطبین
              </a>
            </Button>
            <div className="grid w-full grid-cols-2 gap-3">
              <ShareCardButton url={cardUrl} name={content.name} />
              <Link
                href="/#calculator"
                aria-label="محاسبه پوشش من"
                className="flex flex-col items-center gap-2 rounded-2xl bg-pine-foreground/[0.08] px-3 py-4 text-sm font-bold text-pine-foreground ring-1 ring-inset ring-pine-foreground/15 transition-all hover:bg-pine-foreground/[0.14] hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <Calculator className="size-5" aria-hidden />
                </span>
                محاسبه پوشش من
              </Link>
            </div>
          </div>

          <QrBlock url={cardUrl} size={128} />
        </div>
      </div>
    </div>
  );
}
