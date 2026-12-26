import FaqSection from "@/components/home/FaqSection";
import NeedsDiscoveryForm from "@/components/home/NeedsDiscoveryForm";
import ProfileHero from "@/components/home/ProfileHero";
import ReferralCta from "@/components/home/ReferralCta";
import { cookies } from "next/headers";

import { Reveal } from "@/components/shared/Motion";

import { prisma } from "@/lib/db";
import { REFERRAL_COOKIE_NAME, verifyReferralCookieValue } from "@/lib/referral";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

async function getFaqItems() {
  try {
    return await prisma.faqItem.findMany({
      orderBy: { order: "asc" },
      select: { id: true, category: true, question: true, answer: true },
    });
  } catch {
    return [];
  }
}

async function getReferredByName(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const code = verifyReferralCookieValue(cookieStore.get(REFERRAL_COOKIE_NAME)?.value);
    if (!code) return null;
    const referrer = await prisma.referrer.findUnique({
      where: { code },
      select: { displayName: true },
    });
    return referrer?.displayName ?? null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const [content, faqItems, referredByName] = await Promise.all([
    getSiteContent(),
    getFaqItems(),
    getReferredByName(),
  ]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-8">
      <ProfileHero content={content} />
      <Reveal>
        <NeedsDiscoveryForm title={content.calculatorTitle} description={content.calculatorDesc} />
      </Reveal>
      <Reveal>
        <ReferralCta
          title={content.referralTitle}
          description={content.referralDesc}
          referredByName={referredByName}
        />
      </Reveal>
      <Reveal>
        <FaqSection items={faqItems.slice(0, 5)} title={content.faqPreviewTitle} />
      </Reveal>
    </div>
  );
}
