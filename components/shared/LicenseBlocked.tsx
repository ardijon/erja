import { env } from "@/lib/env";
import { licenseReasonFa, type LicenseFailReason } from "@/lib/license";

/**
 * صفحه انسداد لایسنس — وقتی LICENSE_ENFORCE=1 و کلید نامعتبر/منقضی است،
 * به‌جای کل سایت همین رندر می‌شود (بدون هدر، فوتر و محتوا).
 */
export function LicenseBlocked({ reason }: { reason: LicenseFailReason }) {
  const supportUrl = env.LICENSE_SUPPORT_URL?.trim();

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex size-14 items-center justify-center rounded-full border border-warning/40 bg-warning/10 text-2xl" aria-hidden>
        ⚠
      </div>
      <h1 className="mt-4 text-lg font-bold">سایت موقتاً غیرفعال است</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{licenseReasonFa(reason)}</p>
      {supportUrl ? (
        <a
          href={supportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground"
        >
          تماس با پشتیبانی
        </a>
      ) : null}
    </div>
  );
}

export default LicenseBlocked;
