"use client";

import * as React from "react";
import { Download } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

interface QrBlockProps {
  url: string;
  size?: number;
}

/** QR کوچک کارت دیجیتال روی زمینه تیره + دانلود نسخه بزرگ. */
export function QrBlock({ url, size = 128 }: QrBlockProps) {
  const [loaded, setLoaded] = React.useState(false);
  const [error, setError] = React.useState(false);

  const qrSrc = `/api/qr?url=${encodeURIComponent(url)}&width=${size * 2}`;
  const downloadSrc = `/api/qr?url=${encodeURIComponent(url)}&width=512`;

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm text-pine-foreground/80">خطا در بارگذاری QR</p>
        <p className="max-w-[260px] break-all text-xs text-pine-foreground/60" dir="ltr">
          {url}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative rounded-2xl bg-white p-2.5" style={{ width: size + 20, height: size + 20 }}>
        {!loaded && <Skeleton className="absolute inset-2.5 rounded-lg" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrSrc}
          alt="QR کد کارت دیجیتال"
          width={size}
          height={size}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={`rounded-lg ${loaded ? "block" : "hidden"}`}
          loading="eager"
        />
      </div>
      <p className="text-xs text-pine-foreground/70">برای اشتراک‌گذاری بیشتر اسکن کنید</p>
      <a
        href={downloadSrc}
        download="erja-card-qr.png"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full px-2 py-1"
      >
        <Download className="size-3.5" aria-hidden />
        دانلود QR
      </a>
    </div>
  );
}

export default QrBlock;
