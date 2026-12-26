"use client";

import * as React from "react";
import { Check, Share2 } from "lucide-react";

import { Button } from "@/components/ui/button";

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
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={onShare}
      className="w-full border-pine-foreground/30 bg-transparent text-pine-foreground hover:bg-pine-foreground/10 hover:text-pine-foreground"
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
      {copied ? "لینک کارت کپی شد" : "اشتراک‌گذاری کارت"}
    </Button>
  );
}

export default ShareCardButton;
