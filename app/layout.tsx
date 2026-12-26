import type { Metadata } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";

import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { SiteFooter } from "@/components/shared/SiteFooter";
import { ContactDock } from "@/components/shared/ContactDock";
import { MobileBottomNav } from "@/components/shared/MobileBottomNav";
import { getSiteContent } from "@/lib/site-content";
import { licenseBlockedReason } from "@/lib/license";
import { LicenseBlocked } from "@/components/shared/LicenseBlocked";

const vazirmatn = localFont({
  src: [{ path: "../public/fonts/Vazirmatn-Variable.woff2", style: "normal" }],
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "100 900",
});

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  return {
    title: `${content.name} — ${content.title}`,
    description: content.bio,
    openGraph: {
      title: content.name,
      description: content.shortBio,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getSiteContent();

  // انسداد لایسنس: صفحات عمومی بسته می‌شوند، ولی /admin برای تمدید باز می‌ماند.
  const pathname = (await headers()).get("x-pathname") ?? "";
  const blockedReason = pathname.startsWith("/admin") ? null : licenseBlockedReason();

  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable} suppressHydrationWarning>
      <body className="font-sans bg-background text-foreground min-h-dvh flex flex-col antialiased">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {blockedReason ? (
            <main className="flex-1">
              <LicenseBlocked reason={blockedReason} />
            </main>
          ) : (
            <>
          <SiteHeader siteName={content.name} />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
          <ContactDock
            whatsappNumber={content.whatsapp.number}
            whatsappMessage={content.whatsapp.openerMessage}
            telegramUsername={content.telegram.username}
            telegramMessage={content.telegram.message}
            eitaaUsername={content.eitaa.username}
            eitaaMessage={content.eitaa.message}
            rubikaUsername={content.rubika.username}
            rubikaMessage={content.rubika.message}
          />
          <MobileBottomNav
            phone={content.phone}
            whatsappNumber={content.whatsapp.number}
            whatsappMessage={content.whatsapp.openerMessage}
          />
          <SiteFooter
            phone={content.phone}
            website={content.website}
            address={content.address ?? null}
            agencyCode={content.agencyCode ?? null}
            name={content.name}
            title={content.title}
          />
            </>
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
