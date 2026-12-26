"use client";

import * as React from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ClearReferralButton } from "@/components/ref/ClearReferralButton";

/**
 * «معرفی به دوستان» در صفحه اصلی — دو حالت روشن، بدون کارت گنگ:
 * ۱) مهمان با معرفی آمده: بالای بخش فقط گفته می‌شود با معرفی چه کسی آمده.
 * ۲) مهمان مستقیم آمده: اگر بیمه‌شده ماست، می‌تواند لینک معرفی خودش را بخواهد.
 */
export default function ReferralCta({
  title,
  description,
  referredByName,
}: {
  title?: string;
  description?: string;
  referredByName?: string | null;
}) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (referredByName) {
    return (
      <section aria-label="معرفی به دوستان">
        <Card className="border-primary/30 bg-secondary">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-sm leading-7">
              با معرفی <span className="font-bold">{referredByName}</span> به این صفحه آمدید.
            </p>
            <p className="text-xs leading-6 text-muted-foreground">
              {referredByName} از اطلاعات مالی و نتیجه مشاوره شما باخبر نمی‌شود.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button asChild>
                <Link href="#calculator">محاسبه پوشش من</Link>
              </Button>
              <ClearReferralButton label="معرف من نیست" />
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/referral-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "درخواست ثبت نشد؛ دوباره تلاش کنید");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "درخواست ثبت نشد؛ دوباره تلاش کنید");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="referral-cta-heading">
      <Card>
        <CardHeader>
          <CardTitle id="referral-cta-heading" className="text-base">
            {title || "بیمه‌شده ما هستید؟"}
          </CardTitle>
          <CardDescription className="leading-6">
            {description ||
              "اگر از مشاوره‌تان راضی بودید، لینک معرفی شخصی‌تان را بگیرید و فقط برای کسی بفرستید که فکر می‌کنید به کارش می‌آید. متن آماده هم همراهش می‌آید و لازم نیست چیزی را توضیح دهید."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {done ? (
            <p className="rounded-lg border bg-success/5 p-4 text-center text-sm leading-7">
              درخواست شما ثبت شد. نماینده لینک معرفی و متن آماده را برایتان می‌فرستد.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-3" aria-label="درخواست لینک معرفی">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  aria-label="نام و نام خانوادگی"
                  maxLength={80}
                  required
                  disabled={busy}
                />
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="شماره موبایل (۰۹...)"
                  aria-label="شماره موبایل"
                  inputMode="tel"
                  maxLength={30}
                  required
                  disabled={busy}
                />
              </div>
              {error ? (
                <p className="text-xs text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={busy || !name.trim() || !phone.trim()}>
                {busy ? "در حال ثبت درخواست..." : "دریافت لینک معرفی من"}
              </Button>
              <p className="text-center text-xs leading-6 text-muted-foreground">
                لینک بعد از تأیید نماینده برای همین شماره فرستاده می‌شود.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
