import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/shared/Motion";
import { SealMark } from "@/components/shared/SealMark";
import { formatNumberFa, toPersianDigits } from "@/lib/format";
import type { ResolvedSiteContent } from "@/lib/site-content";

/**
 * معرفی نماینده — دو ستونه در دسکتاپ، عکس بالا در موبایل.
 * تیتر اصلی متن بازاریابی قالب است (نه داده مشتری)؛ نام و آمار از محتوای سایت می‌آید.
 */
export default function ProfileHero({ content }: { content: ResolvedSiteContent }) {
  const { name, title, bio, photo, yearsExperience, insuredCount, satisfactionScore } = content;
  const hasRealPhoto = photo && !photo.includes("profile-placeholder");

  return (
    <section aria-labelledby="profile-heading" className="flex flex-col gap-6">
      <div className="grid items-center gap-6 md:grid-cols-[1.15fr_0.85fr] md:gap-10">
        <div className="relative order-2 flex flex-col items-start gap-4 md:order-1">
          <SealMark className="pointer-events-none absolute -top-8 start-0 size-36 opacity-[0.05]" />
          <p className="text-sm font-bold text-primary-strong">
            {name} · {title} · {toPersianDigits(yearsExperience)} سال سابقه
          </p>
          {/* اثبات اعتماد بالای تیتر (الهام Ethos): امتیاز و تعداد بیمه‌شده پیش از پیام اصلی */}
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <span className="flex items-center gap-0.5" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-primary text-primary" />
              ))}
            </span>
            <span className="tnum">{toPersianDigits(satisfactionScore.toFixed(1))} از ۵</span>
            <span className="font-normal text-muted-foreground">
              · اعتماد {formatNumberFa(insuredCount)}+ بیمه‌شده
            </span>
          </p>
          <h1 id="profile-heading" className="text-3xl font-black leading-snug sm:text-4xl sm:leading-snug">
            خانواده‌تان اگر شما نباشید،
            <br />
            چقدر کم می‌آورد؟
          </h1>
          <p className="max-w-prose text-base leading-8 text-muted-foreground">{bio}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="#calculator">محاسبه پوشش من</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-7">
              <Link href="/card">کارت دیجیتال من</Link>
            </Button>
          </div>
        </div>

        <div className="relative order-1 overflow-hidden rounded-3xl bg-pine md:order-2">
          {hasRealPhoto ? (
            <Image
              src={photo}
              alt={`عکس ${name}`}
              width={640}
              height={720}
              priority
              sizes="(max-width: 768px) 100vw, 400px"
              className="aspect-[4/3] w-full object-cover md:aspect-[8/9]"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full items-center justify-center md:aspect-[8/9]" aria-hidden>
              <SealMark className="size-40 text-pine-foreground opacity-70" />
            </div>
          )}
          <div className="absolute bottom-4 start-4 flex items-center gap-1.5 rounded-2xl bg-card/95 px-3.5 py-2 text-sm font-bold shadow-lg backdrop-blur">
            <Star className="size-4 fill-primary text-primary" aria-hidden />
            <span className="tnum">{toPersianDigits(satisfactionScore.toFixed(1))}</span>
            <span className="font-normal text-muted-foreground">از ۵ · رضایت بیمه‌شده‌ها</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 rounded-3xl bg-pine px-2 py-5 text-center text-pine-foreground">
        <div className="flex flex-col gap-1">
          <CountUp value={insuredCount} suffix="+" className="text-2xl font-black text-primary sm:text-3xl" />
          <span className="text-xs opacity-85">بیمه‌شده</span>
        </div>
        <div className="flex flex-col gap-1">
          <CountUp value={yearsExperience} className="text-2xl font-black text-primary sm:text-3xl" />
          <span className="text-xs opacity-85">سال سابقه</span>
        </div>
        <div className="flex flex-col gap-1">
          <CountUp value={satisfactionScore} fractionDigits={1} className="text-2xl font-black text-primary sm:text-3xl" />
          <span className="text-xs opacity-85">رضایت (از ۵)</span>
        </div>
      </div>
    </section>
  );
}
