"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

export function ClearReferralButton({
  label = "بدون معرفی ادامه می‌دهم",
  redirectTo,
}: {
  label?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch("/api/referral/clear", { method: "POST" });
        } catch {
          // اگر حذف انجام نشد، کاربر همچنان می‌تواند ادامه دهد
        }
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      }}
    >
      {busy ? "در حال حذف معرفی..." : label}
    </Button>
  );
}
