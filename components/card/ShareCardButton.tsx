"use client";

import * as React from "react";
import { Check, Share2 } from "lucide-react";


/** اشتراک کارت: شیتر بومی گوشی؛ اگر نبود، کپی لینک. */
export function ShareCardButton({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = React.useState(false);

  async function onShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `کارت دیجیتال ${name}`, url });
        return;
      } catch {
        // کاربر لغو کرد یا اشتراک ممکن نشد — کپی لینک
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard در دسترس نیست
    }
  }

  return (
    <button
      type="button"
      onClick={onShare}
      aria-label="اشتراک‌گذاری کارت"
      className="flex flex-col items-center gap-2 rounded-2xl bg-pine-foreground/[0.08] px-3 py-4 text-sm font-bold text-pine-foreground ring-1 ring-inset ring-pine-foreground/15 transition-all hover:bg-pine-foreground/[0.14] hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-primary/20 text-primary">
        {copied ? <Check className="size-5" aria-hidden /> : <Share2 className="size-5" aria-hidden />}
      </span>
      {copied ? "لینک کارت کپی شد" : "اشتراک‌گذاری کارت"}
    </button>
  );
}

export default ShareCardButton;
