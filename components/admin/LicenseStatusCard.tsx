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
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3">
        <p className="text-sm font-bold">مشکل لایسنس</p>
        <p className="mt-1 text-xs leading-6 text-muted-foreground">{licenseReasonFa(status.reason)}</p>
      </div>
    );
  }

  const urgent = status.daysLeft <= 30;
  return (
    <div
      role="status"
      className={cn(
        "rounded-lg border px-4 py-3",
        urgent ? "border-warning/40 bg-warning/10" : "border-border bg-muted/40",
      )}
    >
      <p className="text-xs leading-6 text-muted-foreground">
        لایسنس فعال — {status.customer} ({status.domain}) · انقضا {formatDateFa(status.expiresAt)} (
        {toPersianDigits(status.daysLeft)} روز مانده)
        {urgent ? " — برای تمدید با پشتیبانی فروش در تماس باشید." : ""}
      </p>
    </div>
  );
}

export default LicenseStatusCard;
