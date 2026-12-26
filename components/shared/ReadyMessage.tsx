"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { CopyLinkButton, ShareLinkButton } from "@/components/shared/ShareButtons";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

/**
 * پیام آماده با دکمه‌های برچسب‌دار: نماینده لازم نیست متن بنویسد یا
 * حدس بزند هر آیکون چه کاری می‌کند. واتساپ فقط وقتی شماره معرف هست می‌آید.
 */
export function ReadyMessage({
  title,
  message,
  shareUrl,
  phone,
  previewUrl,
  onClose,
}: {
  title: string;
  message: string;
  shareUrl?: string;
  phone?: string | null;
  previewUrl?: string;
  onClose?: () => void;
}) {
  const [showQr, setShowQr] = React.useState(false);
  const whatsappPhone = phone
    ? phone.startsWith("0")
      ? `98${phone.slice(1)}`
      : phone
    : null;
  const telegramShareUrl = shareUrl
    ? `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(message)}`
    : null;

  return (
    <div className="rounded-lg border bg-success/5 p-3">
      <p className="text-xs font-medium">{title}</p>
      <p className="mt-2 whitespace-pre-line rounded-md border bg-background px-3 py-2 text-xs leading-6">
        {message}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <CopyLinkButton url={message} label="کپی پیام" />
        {shareUrl ? (
          <ShareLinkButton url={shareUrl} title="معرفی به دوستان" text={message} />
        ) : null}
        {whatsappPhone ? (
          <Button variant="outline" size="sm" className="h-8" asChild>
            <a href={buildWhatsAppUrl(whatsappPhone, message)} target="_blank" rel="noopener noreferrer">
              ارسال در واتساپ
            </a>
          </Button>
        ) : null}
        {telegramShareUrl ? (
          <Button variant="outline" size="sm" className="h-8" asChild>
            <a href={telegramShareUrl} target="_blank" rel="noopener noreferrer">
              ارسال در تلگرام
            </a>
          </Button>
        ) : null}
        {previewUrl ? (
          <Button variant="outline" size="sm" className="h-8" asChild>
            <Link href={previewUrl} target="_blank">
              ببین دوستت چه می‌بیند
            </Link>
          </Button>
        ) : null}
        {shareUrl ? (
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() => setShowQr((v) => !v)}
            aria-expanded={showQr}
          >
            {showQr ? "بستن QR" : "QR لینک معرفی"}
          </Button>
        ) : null}
        {onClose ? (
          <Button variant="outline" size="sm" className="h-8" onClick={onClose}>
            بستن
          </Button>
        ) : null}
      </div>
      {showQr && shareUrl ? (
        <div className="mt-3 flex flex-col items-center gap-2">
          <Image
            src={`/api/qr?url=${encodeURIComponent(shareUrl)}&width=256`}
            alt="QR لینک معرفی"
            width={160}
            height={160}
            unoptimized
          />
          <a
            className="text-xs underline"
            href={`/api/qr?url=${encodeURIComponent(shareUrl)}&width=512`}
            download="referral-qr.png"
          >
            دانلود QR
          </a>
        </div>
      ) : null}
    </div>
  );
}
