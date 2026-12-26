import { ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";

import { toPersianDigits } from "@/lib/format";
import { licenseReasonFa } from "@/lib/license";
import { cn } from "@/lib/utils";

export type LicenseCardStatus =
  | { ok: true; enforced: true; customer: string; domain: string; expiresAt: string; daysLeft: number }
  | { ok: false; enforced: true; reason: Parameters<typeof licenseReasonFa>[0]; expiresAt?: string }
  | { ok: true; enforced: false };

function formatDateFa(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return toPersianDigits(iso.slice(0, 10));
  }
}

/**
 * وضعیت لایسنس در بالای داشبورد — وقتی قفل فعال نیست هیچ‌چیز رندر نمی‌کند.
 */
export function LicenseStatusCard({ status }: { status: LicenseCardStatus }) {
  if (!status.enforced) return null;

  if (!status.ok) {
    return (
      <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 shadow-sm">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <ShieldAlert className="size-4" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-bold">مشکل لایسنس</p>
          <p className="mt-0.5 text-xs leading-6 text-muted-foreground">{licenseReasonFa(status.reason)}</p>
        </div>
      </div>
    );
  }

  const urgent = status.daysLeft <= 30;
  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 shadow-sm",
        urgent ? "border-warning/40 bg-warning/10" : "border-success/30 bg-success/[0.06]",
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          urgent ? "bg-warning/15 text-warning" : "bg-success/15 text-success",
        )}
      >
        {urgent ? <TriangleAlert className="size-4" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
      </span>
      <p className="min-w-0 flex-1 text-xs leading-6 text-muted-foreground">
        <span className="font-medium text-foreground">لایسنس فعال</span> — {status.customer} (
        <span dir="ltr" className="inline-block">{status.domain}</span>) · انقضا {formatDateFa(status.expiresAt)}
        {urgent ? " — برای تمدید با پشتیبانی فروش در تماس باشید." : ""}
      </p>
      <span
        className={cn(
          "tnum shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
          urgent ? "bg-warning/15 text-warning" : "bg-success/15 text-success",
        )}
      >
        {toPersianDigits(status.daysLeft)} روز مانده
      </span>
    </div>
  );
}

export default LicenseStatusCard;
