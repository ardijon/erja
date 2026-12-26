"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  FileCheck2,
  FileText,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MessagesSquare,
  Pencil,
  PlugZap,
  RefreshCw,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { SealMark } from "@/components/shared/SealMark";

import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/EmptyState";
import { ReadyMessage } from "@/components/shared/ReadyMessage";
import { formatCurrencyIRT, formatNumberFa, normalizeNumericInput, toEnglishDigits, toPersianDigits } from "@/lib/format";
import {
  LEAD_STATUS_META,
  LEAD_STATUSES,
  isStale,
  normalizeStatus,
  type LeadStatus,
} from "@/lib/lead-status";
import { SiteContentForm } from "@/components/admin/SiteContentForm";
import { MessagingSettingsForm } from "@/components/admin/MessagingSettingsForm";
import { cn } from "@/lib/utils";
import { isInactiveReferrer } from "@/lib/referral-report";
import {
  buildGentleFollowUpMessage,
  buildMessageToReferrer,
  buildRatingRequestMessage,
  buildThankReferrerMessage,
} from "@/lib/referral-messages";

interface LeaderboardEntry {
  id: string;
  code: string;
  displayName: string;
  phone: string | null;
  clicks: number;
  leads: number;
  createdAt: string;
}

interface ReferralRequestEntry {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

interface HighRatingEntry {
  id: string;
  rating: number | null;
  submittedAt: string | null;
  referrer: { id: string; code: string; displayName: string; phone: string | null };
}

interface ReadyMessageState {
  title: string;
  message: string;
  shareUrl?: string;
  phone?: string | null;
  previewUrl?: string;
}

interface ReferralShare {
  total: number;
  referred: number;
  percent: number;
}

interface RatingSummary {
  count: number;
  average: number | null;
  displayScore: number;
  isReal: boolean;
}

interface LeadEntry {
  id: string;
  name: string;
  phone: string;
  monthlyIncome: number | null;
  dependents: number | null;
  debt: number | null;
  estimatedCover: number | null;
  message: string | null;
  referrerId: string | null;
  referrerCode: string | null;
  referrerDisplayName: string | null;
  status: string;
  policyNumber: string | null;
  reportPath: string | null;
  createdAt: string;
}

type FetchState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "success";
      agentName: string;
      referrers: LeaderboardEntry[];
      referralRequests: ReferralRequestEntry[];
      highRatings: HighRatingEntry[];
      leads: LeadEntry[];
      referralBaseUrl: string;
      rating?: RatingSummary;
      ratingTokens?: Record<string, string | null>;
      convertedMap?: Record<string, number>;
      referralShare?: ReferralShare;
      lastLeadAt?: Record<string, string>;
    };

type Tab = "overview" | "content" | "settings";

const PAGE_SIZE = 15;

function formatDateFa(iso: string): string {
  try {
    const d = new Date(iso);
    const s = d.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    return s || toPersianDigits(iso.slice(0, 10));
  } catch {
    return toPersianDigits(iso.slice(0, 10));
  }
}

function statusClasses(status: LeadStatus): string {
  switch (status) {
    case "converted":
      return "border-success bg-success text-success-foreground";
    case "follow_up":
      return "border-primary/30 bg-primary/10 text-primary-strong";
    case "lost":
      return "border-border bg-muted/60 text-muted-foreground line-through decoration-muted-foreground/40";
    case "new":
      return "border-warning/40 bg-warning/10 text-warning";
    default:
      return "border-border bg-muted text-foreground";
  }
}

function parseOptionalNumber(value: string): number | null | "invalid" {
  const ascii = toEnglishDigits(value).replace(/[,،٬\s]/g, "").trim();
  if (!ascii) return null;
  const n = Number(ascii);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return "invalid";
  return Math.trunc(n);
}

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams?.get("tab") as Tab) || "overview";
  const [tab, setTab] = React.useState<Tab>(initialTab);
  const [state, setState] = React.useState<FetchState>({ status: "loading" });
  const [logoutLoading, setLogoutLoading] = React.useState(false);
  const [editing, setEditing] = React.useState<{ lead: LeadEntry; initialStatus: string } | null>(null);
  const [deletingLead, setDeletingLead] = React.useState<LeadEntry | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionBusy, setActionBusy] = React.useState(false);

  const [statusFilter, setStatusFilter] = React.useState<"all" | LeadStatus>("all");
  const [query, setQuery] = React.useState("");
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);

  const [newReferrerName, setNewReferrerName] = React.useState("");
  const [newReferrerPhone, setNewReferrerPhone] = React.useState("");
  const [newReferrerBusy, setNewReferrerBusy] = React.useState(false);
  const [newReferrerError, setNewReferrerError] = React.useState<string | null>(null);
  const [deletingReferrer, setDeletingReferrer] = React.useState<LeaderboardEntry | null>(null);
  const [readyMessages, setReadyMessages] = React.useState<ReadyMessageState[]>([]);
  const [dismissedHighRatings, setDismissedHighRatings] = React.useState<string[]>([]);

  React.useEffect(() => {
    const urlTab = (searchParams?.get("tab") as Tab) || "overview";
    if (urlTab !== tab) setTab(urlTab);
  }, [searchParams, tab]);

  const fetchData = React.useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/admin/leaderboard", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        router.refresh();
        return;
      }
      const data = (await res.json()) as {
        agentName?: string;
        referrers?: LeaderboardEntry[];
        referralRequests?: ReferralRequestEntry[];
        highRatings?: HighRatingEntry[];
        leads?: LeadEntry[];
        referralBaseUrl?: string;
        rating?: RatingSummary;
        ratingTokens?: Record<string, string | null>;
        convertedMap?: Record<string, number>;
        referralShare?: ReferralShare;
        lastLeadAt?: Record<string, string>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در بارگذاری داده‌ها");
      }
      setState({
        status: "success",
        agentName: typeof data.agentName === "string" ? data.agentName : "",
        referrers: Array.isArray(data.referrers) ? data.referrers : [],
        referralRequests: Array.isArray(data.referralRequests) ? data.referralRequests : [],
        highRatings: Array.isArray(data.highRatings) ? data.highRatings : [],
        leads: Array.isArray(data.leads) ? data.leads : [],
        referralBaseUrl: typeof data.referralBaseUrl === "string" ? data.referralBaseUrl : "/r",
        rating: data.rating,
        ratingTokens: data.ratingTokens,
        convertedMap: data.convertedMap,
        referralShare: data.referralShare,
        lastLeadAt: data.lastLeadAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "خطا در بارگذاری";
      setState({ status: "error", message: msg });
    }
  }, [router]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function onLogout() {
    setLogoutLoading(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  function referralUrlOf(code: string): string {
    const base = state.status === "success" ? state.referralBaseUrl : "/r";
    return `${base}/${code}`;
  }

  function showReferralMessage(
    referrer: { displayName: string; code: string; phone: string | null },
    title?: string,
  ) {
    const url = referralUrlOf(referrer.code);
    setReadyMessages([
      {
        title:
          title ??
          `پیام آماده برای «${referrer.displayName}» — همین را برایش بفرستید؛ او فقط متن آماده را فوروارد می‌کند:`,
        message: buildMessageToReferrer({
          referrerName: referrer.displayName,
          agentName: state.status === "success" ? state.agentName : "",
          referralUrl: url,
        }),
        shareUrl: url,
        phone: referrer.phone,
        previewUrl: `/ref/${referrer.code}`,
      },
    ]);
  }

  function showConversionPrompts(data: {
    createdReferrer?: { code: string; displayName: string; phone: string | null } | null;
    thankReferrer?: { code: string; displayName: string; phone: string | null } | null;
  }) {
    const prompts: ReadyMessageState[] = [];
    if (data.thankReferrer) {
      prompts.push({
        title: `بیمه‌نامه صادر شد — پیام تشکر آماده برای معرف «${data.thankReferrer.displayName}»:`,
        message: buildThankReferrerMessage({ referrerName: data.thankReferrer.displayName }),
        phone: data.thankReferrer.phone,
      });
    }
    if (data.createdReferrer) {
      const url = referralUrlOf(data.createdReferrer.code);
      prompts.push({
        title: `بیمه‌نامه «${data.createdReferrer.displayName}» صادر شد — حالا لینک معرفی خودش آماده است:`,
        message: buildMessageToReferrer({
          referrerName: data.createdReferrer.displayName,
          agentName: state.status === "success" ? state.agentName : "",
          referralUrl: url,
        }),
        shareUrl: url,
        phone: data.createdReferrer.phone,
        previewUrl: `/ref/${data.createdReferrer.code}`,
      });
    }
    if (prompts.length > 0) setReadyMessages(prompts);
  }

  async function onCreateRatingRequest(r: LeaderboardEntry) {
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/rating-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ referrerId: r.id }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در ساخت لینک امتیاز");
      }
      const base = state.status === "success" ? state.referralBaseUrl.replace(/\/r$/, "") : "";
      const ratingUrl = `${base}/rate/${data.token}`;
      setReadyMessages([
        {
          title: `درخواست امتیاز از «${r.displayName}» — فقط امتیاز، بدون درخواست معرفی هم‌زمان:`,
          message: buildRatingRequestMessage({ referrerName: r.displayName, ratingUrl }),
          shareUrl: ratingUrl,
          phone: r.phone,
        },
      ]);
      await fetchData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در ساخت لینک امتیاز");
    } finally {
      setActionBusy(false);
    }
  }

  async function onCreateReferrer(e: React.FormEvent) {
    e.preventDefault();
    const name = newReferrerName.trim();
    if (!name) {
      setNewReferrerError("نام بیمه‌شده را وارد کنید");
      return;
    }
    setNewReferrerBusy(true);
    setNewReferrerError(null);
    try {
      const res = await fetch("/api/admin/referrers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: name,
          phone: newReferrerPhone.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        referrer?: { code: string; displayName: string; phone: string | null };
        alreadyExisted?: boolean;
        error?: string;
      };
      if (!res.ok || !data.referrer) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در ساخت لینک معرفی");
      }
      setNewReferrerName("");
      setNewReferrerPhone("");
      await fetchData();
      showReferralMessage(
        data.referrer,
        data.alreadyExisted
          ? `«${data.referrer.displayName}» قبلاً لینک معرفی داشت؛ همان لینک قبلی است:`
          : undefined,
      );
    } catch (err) {
      setNewReferrerError(err instanceof Error ? err.message : "خطا در ساخت لینک معرفی");
    } finally {
      setNewReferrerBusy(false);
    }
  }

  async function onReviewReferralRequest(req: ReferralRequestEntry, action: "approve" | "reject") {
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/referral-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: req.id, action }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        referrer?: { code: string; displayName: string; phone: string | null } | null;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در بررسی درخواست");
      }
      await fetchData();
      if (action === "approve" && data.referrer) {
        showReferralMessage(
          data.referrer,
          `درخواست «${data.referrer.displayName}» تأیید شد — پیام آماده را برایش بفرستید:`,
        );
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در بررسی درخواست");
    } finally {
      setActionBusy(false);
    }
  }

  async function onDeleteReferrerConfirmed() {
    if (!deletingReferrer) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/referrers?id=${encodeURIComponent(deletingReferrer.id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در حذف لینک معرفی");
      }
      setDeletingReferrer(null);
      await fetchData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در حذف لینک معرفی");
    } finally {
      setActionBusy(false);
    }
  }

  async function onSaveEdit(payload: Record<string, unknown>) {
    if (!editing) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/leads/${editing.lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        createdReferrer?: { code: string; displayName: string; phone: string | null } | null;
        thankReferrer?: { code: string; displayName: string; phone: string | null } | null;
      };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در ذخیره تغییرات");
      }
      setEditing(null);
      await fetchData();
      showConversionPrompts(data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در ذخیره تغییرات");
    } finally {
      setActionBusy(false);
    }
  }

  async function onDeleteConfirmed() {
    if (!deletingLead) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/leads/${deletingLead.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در حذف سرنخ");
      }
      setDeletingLead(null);
      await fetchData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در حذف سرنخ");
    } finally {
      setActionBusy(false);
    }
  }

  async function onQuickStatus(lead: LeadEntry, nextStatus: LeadStatus) {
    if (nextStatus === normalizeStatus(lead.status)) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        createdReferrer?: { code: string; displayName: string; phone: string | null } | null;
        thankReferrer?: { code: string; displayName: string; phone: string | null } | null;
      };
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "خطا در تغییر وضعیت");
      }
      await fetchData();
      showConversionPrompts(data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "خطا در تغییر وضعیت");
    } finally {
      setActionBusy(false);
    }
  }

  const leads = React.useMemo(
    () => (state.status === "success" ? state.leads : []),
    [state],
  );

  // فاز ۳ — مرتب‌سازی معرف‌ها بر اساس بیمه‌نامه صادرشده (کیفیت، نه کلیک خام)
  const sortedReferrers = React.useMemo(() => {
    const referrers = state.status === "success" ? state.referrers : [];
    const map = state.status === "success" ? (state.convertedMap ?? {}) : {};
    return [...referrers].sort((a, b) => {
      const convDiff = (map[b.id] ?? 0) - (map[a.id] ?? 0);
      if (convDiff !== 0) return convDiff;
      if (b.leads !== a.leads) return b.leads - a.leads;
      return b.clicks - a.clicks;
    });
  }, [state]);

  const counts = React.useMemo(() => {
    const c: Record<string, number> = { all: leads.length };
    for (const s of LEAD_STATUSES) c[s] = 0;
    for (const l of leads) c[normalizeStatus(l.status)] += 1;
    return c;
  }, [leads]);

  const filteredLeads = React.useMemo(() => {
    const q = toEnglishDigits(query.trim()).toLowerCase();
    let list = leads.filter((l) => {
      if (statusFilter !== "all" && normalizeStatus(l.status) !== statusFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        (l.policyNumber ?? "").toLowerCase().includes(q) ||
        (l.referrerDisplayName ?? "").toLowerCase().includes(q)
      );
    });
    list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }, [leads, statusFilter, query]);

  React.useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [statusFilter, query]);

  const visibleLeads = filteredLeads.slice(0, visibleCount);
  const remaining = filteredLeads.length - visibleLeads.length;

  if (state.status === "loading") {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-20" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Card className="admin-card">
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
        <Card className="admin-card">
          <CardHeader>
            <Skeleton className="h-5 w-24" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">داشبورد</h1>
          <Button variant="outline" size="sm" onClick={onLogout} disabled={logoutLoading}>
            خروج
          </Button>
        </div>
        <Card className="admin-card">
          <CardContent className="py-8 text-center">
            <p className="text-sm text-destructive leading-7">{state.message}</p>
            <Button variant="outline" className="mt-4" onClick={fetchData}>
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { referrers } = state;

  const referredLeads = state.referralShare?.referred ?? leads.filter((l) => l.referrerId).length;
  const referralPercent =
    state.referralShare?.percent ?? (leads.length > 0 ? Math.round((referredLeads / leads.length) * 100) : 0);
  const summaryStats = [
    {
      label: "سرنخ جدید",
      value: formatNumberFa(counts.new ?? 0),
      caption: "هنوز تماسی گرفته نشده",
      icon: UserPlus,
      pine: true,
    },
    {
      label: "کل سرنخ‌ها",
      value: formatNumberFa(leads.length),
      caption: "همه درخواست‌های مشاوره",
      icon: Users,
      pine: false,
    },
    {
      label: "سهم معرفی",
      value: `${toPersianDigits(referralPercent)}٪`,
      caption: `${formatNumberFa(referredLeads)} از ${formatNumberFa(leads.length)} درخواست با معرف`,
      icon: Share2,
      pine: false,
    },
    {
      label: "بیمه‌نامه صادرشده",
      value: formatNumberFa(counts.converted ?? 0),
      caption:
        leads.length > 0
          ? `${toPersianDigits(Math.round(((counts.converted ?? 0) / leads.length) * 100))}٪ از کل سرنخ‌ها`
          : "هنوز سرنخی ثبت نشده",
      icon: FileCheck2,
      pine: false,
    },
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pine shadow-sm">
            <SealMark className="size-7" />
          </span>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold leading-6">داشبورد</h1>
            <Button variant="ghost" size="sm" asChild className="h-auto justify-start px-0 py-0 text-xs text-muted-foreground hover:bg-transparent hover:text-primary-strong">
              <Link href="/" aria-label="بازگشت به صفحه اصلی" title="بازگشت به صفحه اصلی">
                <ArrowRight className="size-3.5" aria-hidden />
                بازگشت به صفحه اصلی
              </Link>
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="rounded-full" onClick={fetchData}>
            <RefreshCw className="size-4" aria-hidden />
            بروزرسانی
          </Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={onLogout} disabled={logoutLoading}>
            <LogOut className="size-4" aria-hidden />
            {logoutLoading ? "در حال خروج..." : "خروج"}
          </Button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-full border bg-muted/60 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="بخش‌های داشبورد">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overview"}
          onClick={() => router.replace("/admin/dashboard")}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            tab === "overview"
              ? "bg-pine text-pine-foreground shadow-sm dark:bg-primary dark:text-primary-foreground"
              : "text-muted-foreground hover:bg-card hover:text-foreground",
          )}
        >
          <LayoutDashboard className={cn("size-4", tab === "overview" && "text-primary dark:text-primary-foreground")} aria-hidden />
          مرور
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "content"}
          onClick={() => router.replace("/admin/dashboard?tab=content")}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            tab === "content"
              ? "bg-pine text-pine-foreground shadow-sm dark:bg-primary dark:text-primary-foreground"
              : "text-muted-foreground hover:bg-card hover:text-foreground",
          )}
        >
          <LayoutTemplate className={cn("size-4", tab === "content" && "text-primary dark:text-primary-foreground")} aria-hidden />
          محتوای صفحه اصلی
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "settings"}
          onClick={() => router.replace("/admin/settings")}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            tab === "settings"
              ? "bg-pine text-pine-foreground shadow-sm dark:bg-primary dark:text-primary-foreground"
              : "text-muted-foreground hover:bg-card hover:text-foreground",
          )}
        >
          <PlugZap className={cn("size-4", tab === "settings" && "text-primary dark:text-primary-foreground")} aria-hidden />
          تنظیمات اتصال
        </button>
      </div>

      {tab === "overview" ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="خلاصه وضعیت">
            {summaryStats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className={cn(
                    "admin-card relative overflow-hidden border p-4",
                    stat.pine ? "border-pine bg-pine text-pine-foreground dark:border-primary/30" : "bg-card text-card-foreground",
                  )}
                >
                  {stat.pine ? (
                    <SealMark className="pointer-events-none absolute -end-6 -top-6 size-24 opacity-[0.09]" />
                  ) : null}
                  <div className="relative flex items-center justify-between gap-2">
                    <p className={cn("text-xs font-medium", stat.pine ? "text-pine-foreground/75" : "text-muted-foreground")}>
                      {stat.label}
                    </p>
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full",
                        stat.pine ? "bg-pine-foreground/10 text-primary" : "bg-primary/10 text-primary-strong",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                  </div>
                  <p className={cn("tnum relative mt-2 text-3xl font-bold leading-9", !stat.pine && "text-pine dark:text-pine-foreground")}>
                    {stat.value}
                  </p>
                  <p className={cn("relative mt-1 text-xs leading-5", stat.pine ? "text-pine-foreground/70" : "text-muted-foreground")}>
                    {stat.caption}
                  </p>
                </div>
              );
            })}
          </div>

          <Card className="admin-card">
            <CardHeader className="gap-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="flex size-8 items-center justify-center rounded-full bg-pine text-primary">
                  <Share2 className="size-4" aria-hidden />
                </span>
                معرفی به دوستان
              </CardTitle>
              <ol className="grid gap-2 sm:grid-cols-3" aria-label="مراحل معرفی به دوستان">
                {[
                  "لینک معرفی بیمه‌شده را بسازید",
                  "پیام آماده را برایش بفرستید",
                  "او فقط همان متن را برای دوستش فوروارد می‌کند",
                ].map((step, i) => (
                  <li
                    key={step}
                    className="flex items-center gap-2.5 rounded-xl border bg-muted/40 px-3 py-2.5 text-xs leading-6"
                  >
                    <span className="tnum flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {toPersianDigits(i + 1)}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="text-xs leading-6 text-muted-foreground">
                لینک منقضی نمی‌شود؛ اگر دوست تا ۳۰ روز بعد از باز کردن لینک درخواست مشاوره بدهد، با نام همین معرف ثبت می‌شود.
              </p>
              <form
                onSubmit={onCreateReferrer}
                className="flex flex-col gap-2 sm:flex-row"
                aria-label="ساخت لینک معرفی بیمه‌شده"
              >
                <Input
                  value={newReferrerName}
                  onChange={(e) => setNewReferrerName(e.target.value)}
                  placeholder="نام بیمه‌شده"
                  aria-label="نام بیمه‌شده"
                  className="h-11 rounded-xl bg-card"
                  maxLength={80}
                  disabled={newReferrerBusy}
                />
                <Input
                  value={newReferrerPhone}
                  onChange={(e) => setNewReferrerPhone(e.target.value)}
                  placeholder="شماره موبایل او (برای ارسال واتساپ)"
                  aria-label="شماره موبایل بیمه‌شده"
                  inputMode="tel"
                  dir="ltr"
                  className="h-11 rounded-xl bg-card text-left tnum"
                  maxLength={30}
                  disabled={newReferrerBusy}
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={newReferrerBusy || !newReferrerName.trim()}
                  className="h-11 shrink-0 rounded-full px-5"
                >
                  {newReferrerBusy ? "در حال ساخت..." : "ساخت لینک معرفی"}
                </Button>
              </form>
              {newReferrerError ? (
                <p className="text-xs text-destructive" role="alert">
                  {newReferrerError}
                </p>
              ) : null}
              {actionError ? (
                <p className="text-xs text-destructive" role="alert">
                  {actionError}
                </p>
              ) : null}
              {state.referralShare && state.referralShare.total > 0 ? (
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
                  سهم معرفی از کل درخواست‌های مشاوره:{" "}
                  <span className="font-medium text-foreground">
                    {toPersianDigits(state.referralShare.percent)}٪
                  </span>{" "}
                  ({formatNumberFa(state.referralShare.referred)} از{" "}
                  {formatNumberFa(state.referralShare.total)})
                </p>
              ) : null}
              {state.rating ? (
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
                  <Star
                    className={state.rating.isReal ? "size-3.5 fill-warning text-warning" : "size-3.5"}
                    aria-hidden
                  />
                  رضایت: {toPersianDigits(state.rating.displayScore)}
                  {state.rating.isReal
                    ? ` (واقعی از ${formatNumberFa(state.rating.count)} امتیاز)`
                    : " (دستی — با ۳ امتیاز واقعی جایگزین می‌شود)"}
                </p>
              ) : null}

              {state.referralRequests.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-xl border p-3">
                  <p className="text-xs font-medium">
                    درخواست لینک معرفی از بیمه‌شده‌ها ({formatNumberFa(state.referralRequests.length)})
                  </p>
                  {state.referralRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2 transition-colors hover:border-primary/30"
                    >
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{req.name}</span>
                        <span className="text-xs text-muted-foreground">
                          <span dir="ltr" className="tnum">
                            {toPersianDigits(req.phone)}
                          </span>{" "}
                          · {formatDateFa(req.createdAt)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="h-8 rounded-full px-3.5"
                          disabled={actionBusy}
                          onClick={() => void onReviewReferralRequest(req, "approve")}
                        >
                          تأیید و ساخت لینک
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-full px-3.5"
                          disabled={actionBusy}
                          onClick={() => void onReviewReferralRequest(req, "reject")}
                        >
                          رد
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {state.highRatings.filter((r) => !dismissedHighRatings.includes(r.id)).length > 0 ? (
                <div className="flex flex-col gap-2 rounded-xl border bg-success/5 p-3">
                  <p className="text-xs font-medium">رضایت بالا — لحظه مناسب پیشنهاد معرفی</p>
                  {state.highRatings
                    .filter((r) => !dismissedHighRatings.includes(r.id))
                    .map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 transition-colors hover:border-success/40"
                      >
                        <span className="text-sm">
                          {r.referrer.displayName} امتیاز {toPersianDigits(r.rating ?? 0)} داده است
                        </span>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="h-8 rounded-full px-3.5"
                            onClick={() => showReferralMessage(r.referrer)}
                          >
                            ارسال پیام معرفی
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-full px-3.5"
                            onClick={() =>
                              setDismissedHighRatings((prev) => [...prev, r.id])
                            }
                          >
                            بستن
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              ) : null}

              {readyMessages.map((msg, i) => (
                <ReadyMessage
                  key={`${msg.title}-${i}`}
                  {...msg}
                  onClose={() =>
                    setReadyMessages((prev) => prev.filter((_, j) => j !== i))
                  }
                />
              ))}
            </CardHeader>
            <CardContent className="p-0">
              {referrers.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    className="rounded-2xl border-primary/25 bg-primary/[0.03]"
                    title="هنوز لینک معرفی ساخته نشده"
                    description="نام و شماره بیمه‌شده راضی را بالا وارد کنید تا لینک معرفی و پیام آماده‌اش ساخته شود."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto rounded-b-2xl [&>div]:rounded-none [&>div]:border-0">
                  <Table className="min-w-[600px]">
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="sticky start-0 z-10 bg-secondary text-xs shadow-[-12px_0_12px_-12px_rgb(23_53_43/0.35)]">بیمه‌شده معرف</TableHead>
                        <TableHead className="text-xs">نتیجه معرفی‌های او</TableHead>
                        <TableHead className="text-xs">عملیات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedReferrers.map((r) => (
                        <TableRow className="hover:bg-primary/[0.04]" key={r.id}>
                          <TableCell className="sticky start-0 z-10 bg-card font-medium shadow-[-12px_0_12px_-12px_rgb(23_53_43/0.35)]">
                            {r.displayName}
                            {r.phone ? (
                              <span dir="ltr" className="block text-xs font-normal text-muted-foreground tnum">
                                {toPersianDigits(r.phone)}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm">
                            {formatNumberFa(r.leads)} درخواست مشاوره،{" "}
                            <span className="font-medium text-success">
                              {formatNumberFa(state.convertedMap?.[r.id] ?? 0)} بیمه‌نامه
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              لینک {formatNumberFa(r.clicks)} بار باز شده
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1">
                              <Button
                                size="sm"
                                className="h-8 rounded-full px-3.5"
                                onClick={() => showReferralMessage(r)}
                              >
                                ارسال پیام آماده
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-full px-3.5"
                                disabled={actionBusy}
                                onClick={() => void onCreateRatingRequest(r)}
                              >
                                درخواست امتیاز
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-full px-3.5"
                                onClick={() => {
                                  const url = referralUrlOf(r.code);
                                  setReadyMessages([
                                    {
                                      title: `پیام ملایم برای «${r.displayName}» — بدون آمار و بدون فشار:`,
                                      message: buildGentleFollowUpMessage({
                                        referrerName: r.displayName,
                                        agentName: state.agentName,
                                        referralUrl: url,
                                      }),
                                      shareUrl: url,
                                      phone: r.phone,
                                      previewUrl: `/ref/${r.code}`,
                                    },
                                  ]);
                                }}
                              >
                                پیام ملایم
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 rounded-full px-2.5 text-destructive"
                                aria-label={`حذف لینک معرفی ${r.displayName}`}
                                onClick={() => setDeletingReferrer(r)}
                              >
                                <Trash2 className="size-4" aria-hidden />
                                حذف
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="admin-card">
            <CardHeader className="gap-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="flex size-8 items-center justify-center rounded-full bg-pine text-primary">
                  <Inbox className="size-4" aria-hidden />
                </span>
                سرنخ‌ها
                <span className="tnum rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary-strong">
                  {formatNumberFa(leads.length)}
                </span>
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="فیلتر وضعیت و جستجو">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  aria-pressed={statusFilter === "all"}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    statusFilter === "all"
                      ? "border-pine bg-pine text-pine-foreground shadow-sm dark:border-primary dark:bg-primary dark:text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  همه ({formatNumberFa(counts.all)})
                </button>
                {LEAD_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    aria-pressed={statusFilter === s}
                    title={LEAD_STATUS_META[s].description}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      statusFilter === s
                        ? "border-pine bg-pine text-pine-foreground shadow-sm dark:border-primary dark:bg-primary dark:text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {LEAD_STATUS_META[s].label} ({formatNumberFa(counts[s])})
                  </button>
                ))}
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجو…"
                  aria-label="جستجوی سرنخ"
                  className="ms-auto h-10 w-full rounded-full bg-card px-4 sm:w-52"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {filteredLeads.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    className="rounded-2xl border-primary/25 bg-primary/[0.03]"
                    title={query || statusFilter !== "all" ? "موردی مطابق فیلتر یافت نشد" : "هنوز سرنخی ثبت نشده"}
                    description={
                      query || statusFilter !== "all"
                        ? "فیلتر یا عبارت جستجو را تغییر دهید."
                        : "سرنخ‌ها پس از ثبت فرم مشاوره در این جدول نمایش داده می‌شوند."
                    }
                  />
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-b-2xl [&>div]:rounded-none [&>div]:border-0">
                    <Table className="min-w-[760px]">
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="sticky start-0 z-10 bg-secondary text-xs shadow-[-12px_0_12px_-12px_rgb(23_53_43/0.35)]">نام</TableHead>
                          <TableHead className="text-xs">تلفن</TableHead>
                          <TableHead className="text-xs">منبع</TableHead>
                          <TableHead className="text-xs">برآورد</TableHead>
                          <TableHead className="text-xs">وضعیت</TableHead>
                          <TableHead className="text-xs">تاریخ</TableHead>
                          <TableHead className="text-xs">عملیات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleLeads.map((l) => {
                          const st = normalizeStatus(l.status);
                          const stale = isStale(l.createdAt, st);
                          return (
                            <TableRow className="hover:bg-primary/[0.04]" key={l.id}>
                              <TableCell className="sticky start-0 z-10 whitespace-nowrap bg-card font-medium shadow-[-12px_0_12px_-12px_rgb(23_53_43/0.35)]">
                                <span className="inline-flex items-center gap-1.5">
                                  {stale ? (
                                    <span
                                      className="inline-block size-2 shrink-0 rounded-full bg-warning"
                                      title="زمان پیگیری فرا رسیده"
                                      aria-label="زمان پیگیری فرا رسیده"
                                    />
                                  ) : null}
                                  {l.name}
                                </span>
                              </TableCell>
                              <TableCell dir="ltr" className="whitespace-nowrap text-left tnum">
                                {toPersianDigits(l.phone)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                {l.referrerDisplayName ? (
                                  <span>معرفی {l.referrerDisplayName}</span>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="tnum whitespace-nowrap">
                                {typeof l.estimatedCover === "number" ? (
                                  formatCurrencyIRT(l.estimatedCover)
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                <select
                                  value={st}
                                  onChange={(e) => void onQuickStatus(l, e.target.value as LeadStatus)}
                                  disabled={actionBusy}
                                  aria-label={`تغییر وضعیت ${l.name}`}
                                  className={cn(
                                    "cursor-pointer rounded-full border px-2 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                    statusClasses(st),
                                  )}
                                >
                                  {LEAD_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {LEAD_STATUS_META[s].label}
                                    </option>
                                  ))}
                                </select>
                                {l.policyNumber ? (
                                  <span dir="ltr" className="mt-1 block text-xs text-muted-foreground">
                                    #{l.policyNumber}
                                  </span>
                                ) : null}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                {formatDateFa(l.createdAt)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-full px-2"
                                    aria-label={`ویرایش سرنخ ${l.name}`}
                                    title="ویرایش"
                                    onClick={() => setEditing({ lead: l, initialStatus: st })}
                                  >
                                    <Pencil className="size-4" aria-hidden />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-full px-2 text-success"
                                    aria-label={`تبدیل به بیمه‌نامه: ${l.name}`}
                                    title="تبدیل به بیمه‌نامه"
                                    disabled={st === "converted"}
                                    onClick={() => setEditing({ lead: l, initialStatus: "converted" })}
                                  >
                                    <FileCheck2 className="size-4" aria-hidden />
                                  </Button>
                                  {l.reportPath ? (
                                    <Button
                                      asChild
                                      variant="ghost"
                                      size="sm"
                                      className="rounded-full px-2"
                                      aria-label={`گزارش شکاف پوشش ${l.name}`}
                                      title="گزارش شکاف پوشش"
                                    >
                                      <a href={l.reportPath} target="_blank" rel="noreferrer">
                                        <FileText className="size-4" aria-hidden />
                                      </a>
                                    </Button>
                                  ) : null}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-full px-2 text-destructive"
                                    aria-label={`حذف سرنخ ${l.name}`}
                                    title="حذف"
                                    onClick={() => setDeletingLead(l)}
                                  >
                                    <Trash2 className="size-4" aria-hidden />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                  {remaining > 0 ? (
                    <div className="border-t p-3 text-center">
                      <Button variant="outline" size="sm" className="h-10 rounded-full px-5" onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}>
                        نمایش {formatNumberFa(Math.min(remaining, PAGE_SIZE))} بیشتر
                        <span className="text-muted-foreground"> ({formatNumberFa(remaining)} باقی‌مانده)</span>
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>

          {(() => {
            if (state.status !== "success") return null;
            const lastMap = state.lastLeadAt ?? {};
            const convMap = state.convertedMap ?? {};
            const inactive = referrers.filter((r) =>
              isInactiveReferrer(r.createdAt, lastMap[r.id] ?? null),
            );
            if (inactive.length === 0) return null;
            return (
              <Card className="admin-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-[15px]">
                    <span className="flex size-8 items-center justify-center rounded-full bg-pine text-primary">
                      <MessagesSquare className="size-4" aria-hidden />
                    </span>
                    فرصت گفت‌وگوی دوباره با معرف‌ها
                  </CardTitle>
                  <p className="text-xs leading-5 text-muted-foreground">
                    مدتی است از این معرف‌ها درخواست تازه‌ای نیامده؛ یک پیام ملایم و بدون آمار می‌تواند گفت‌وگو را دوباره باز کند.
                  </p>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 p-4 pt-0">
                  {inactive.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2 transition-colors hover:border-primary/30"
                    >
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{r.displayName}</span>
                        <span className="text-xs text-muted-foreground">
                          {lastMap[r.id]
                            ? `آخرین درخواست معرفی: ${formatDateFa(lastMap[r.id])}`
                            : `از ${formatDateFa(r.createdAt)} هنوز درخواستی نیامده`}
                          {convMap[r.id] ? ` — ${formatNumberFa(convMap[r.id])} بیمه‌نامه صادرشده` : ""}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-full px-3.5"
                        onClick={() => {
                          const url = referralUrlOf(r.code);
                          setReadyMessages([
                            {
                              title: `پیام ملایم برای «${r.displayName}» — بدون آمار و بدون فشار:`,
                              message: buildGentleFollowUpMessage({
                                referrerName: r.displayName,
                                agentName: state.agentName,
                                referralUrl: url,
                              }),
                              shareUrl: url,
                              phone: r.phone,
                              previewUrl: `/ref/${r.code}`,
                            },
                          ]);
                        }}
                      >
                        پیام ملایم
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })()}
        </>
      ) : tab === "content" ? (
        <SiteContentForm />
      ) : (
        <MessagingSettingsForm />
      )}

      {editing ? (
        <EditLeadDialog
          lead={editing.lead}
          initialStatus={editing.initialStatus}
          busy={actionBusy}
          error={actionError}
          onClose={() => {
            setEditing(null);
            setActionError(null);
          }}
          onSave={onSaveEdit}
        />
      ) : null}

      {deletingLead ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-pine/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تایید حذف سرنخ"
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionBusy) setDeletingLead(null);
          }}
        >
          <Card className="admin-card w-full max-w-sm">
            <CardContent className="flex flex-col gap-4 p-6">
              <p className="text-sm leading-7">
                سرنخ «{deletingLead.name}» برای همیشه حذف شود؟ این عمل قابل بازگشت نیست.
              </p>
              {actionError ? <p className="text-xs text-destructive">{actionError}</p> : null}
              <div className="flex gap-3">
                <Button
                  variant="destructive"
                  className="h-11 flex-1 rounded-full"
                  onClick={() => void onDeleteConfirmed()}
                  disabled={actionBusy}
                >
                  {actionBusy ? "در حال حذف..." : "حذف کن"}
                </Button>
                <Button variant="outline" className="h-11 flex-1 rounded-full" onClick={() => setDeletingLead(null)} disabled={actionBusy}>
                  انصراف
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {deletingReferrer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-pine/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تایید حذف لینک معرفی"
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionBusy) setDeletingReferrer(null);
          }}
        >
          <Card className="admin-card w-full max-w-sm">
            <CardContent className="flex flex-col gap-4 p-6">
              <p className="text-sm leading-7">
                لینک معرفی «{deletingReferrer.displayName}» حذف شود؟ لینک او غیرفعال می‌شود؛ درخواست‌های قبلی‌اش می‌مانند ولی
                دیگر به او نسبت داده نمی‌شوند.
              </p>
              {actionError ? <p className="text-xs text-destructive">{actionError}</p> : null}
              <div className="flex gap-3">
                <Button
                  variant="destructive"
                  className="h-11 flex-1 rounded-full"
                  onClick={() => void onDeleteReferrerConfirmed()}
                  disabled={actionBusy}
                >
                  {actionBusy ? "در حال حذف..." : "حذف کن"}
                </Button>
                <Button variant="outline" className="h-11 flex-1 rounded-full" onClick={() => setDeletingReferrer(null)} disabled={actionBusy}>
                  انصراف
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default DashboardClient;

function EditLeadDialog({
  lead,
  initialStatus,
  busy,
  error,
  onClose,
  onSave,
}: {
  lead: LeadEntry;
  initialStatus: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => void;
}) {
  const [name, setName] = React.useState(lead.name);
  const [phone, setPhone] = React.useState(lead.phone);
  const [status, setStatus] = React.useState(initialStatus);
  const [policyNumber, setPolicyNumber] = React.useState(lead.policyNumber ?? "");
  const [income, setIncome] = React.useState(
    lead.monthlyIncome !== null ? formatNumberFa(lead.monthlyIncome) : "",
  );
  const [dependents, setDependents] = React.useState(
    lead.dependents !== null ? toPersianDigits(lead.dependents) : "",
  );
  const [debt, setDebt] = React.useState(lead.debt !== null ? formatNumberFa(lead.debt) : "");
  const [estimatedCover, setEstimatedCover] = React.useState(
    lead.estimatedCover !== null ? formatNumberFa(lead.estimatedCover) : "",
  );
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const isConverted = status === "converted";

  function buildPayload(): Record<string, unknown> | null {
    const invalid: string[] = [];
    if (!name.trim()) invalid.push("نام");
    if (phone.trim().length < 7) invalid.push("شماره تماس");

    const incomeVal = parseOptionalNumber(income);
    if (incomeVal === "invalid") invalid.push("درآمد ماهانه");
    const depVal = parseOptionalNumber(dependents);
    if (depVal === "invalid" || (depVal !== null && depVal > 20)) invalid.push("تعداد وابستگان");
    const debtVal = parseOptionalNumber(debt);
    if (debtVal === "invalid") invalid.push("بدهی");
    const coverVal = parseOptionalNumber(estimatedCover);
    if (coverVal === "invalid") invalid.push("برآورد پوشش");

    if (invalid.length > 0) return null;

    return {
      name: name.trim(),
      phone: phone.trim(),
      status,
      policyNumber: isConverted && policyNumber.trim() ? policyNumber.trim() : null,
      monthlyIncome: incomeVal,
      dependents: depVal,
      debt: debtVal,
      estimatedCover: coverVal,
    };
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-pine/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ویرایش سرنخ"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <Card className="admin-card my-auto w-full max-w-lg">
        <CardContent className="relative flex flex-col gap-4 p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="absolute end-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            disabled={busy}
          >
            <X className="size-4" aria-hidden />
          </button>

          <p className="flex items-center gap-2 text-[15px] font-bold">
            <span className="flex size-8 items-center justify-center rounded-full bg-pine text-primary">
              <Pencil className="size-4" aria-hidden />
            </span>
            ویرایش سرنخ
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-name" className="text-xs font-medium">نام و نام خانوادگی *</label>
              <Input className="h-11 rounded-xl bg-card" id="edit-lead-name" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-phone" className="text-xs font-medium">شماره تماس *</label>
              <Input className="h-11 rounded-xl bg-card text-left tnum" id="edit-lead-phone" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-status" className="text-xs font-medium">وضعیت</label>
              <select
                id="edit-lead-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={busy}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {LEAD_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
            {isConverted ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-lead-policy" className="text-xs font-medium">شماره بیمه‌نامه (اختیاری)</label>
                <Input
                  className="h-11 rounded-xl bg-card text-left tnum"
                  id="edit-lead-policy"
                  dir="ltr"
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  placeholder="مثلاً ۱۲۳۴۵۶۷"
                  disabled={busy}
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-income" className="text-xs font-medium">درآمد ماهانه (تومان)</label>
              <Input
                className="h-11 rounded-xl bg-card text-left tnum"
                id="edit-lead-income"
                dir="ltr"
                inputMode="numeric"
                value={income}
                onChange={(e) => setIncome(normalizeNumericInput(e.target.value))}
                disabled={busy}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-dep" className="text-xs font-medium">افراد وابسته</label>
              <Input
                className="h-11 rounded-xl bg-card text-left tnum"
                id="edit-lead-dep"
                dir="ltr"
                inputMode="numeric"
                value={dependents}
                onChange={(e) => setDependents(normalizeNumericInput(e.target.value))}
                disabled={busy}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-debt" className="text-xs font-medium">بدهی (تومان)</label>
              <Input
                className="h-11 rounded-xl bg-card text-left tnum"
                id="edit-lead-debt"
                dir="ltr"
                inputMode="numeric"
                value={debt}
                onChange={(e) => setDebt(normalizeNumericInput(e.target.value))}
                disabled={busy}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-lead-cover" className="text-xs font-medium">برآورد پوشش (تومان)</label>
              <Input
                className="h-11 rounded-xl bg-card text-left tnum"
                id="edit-lead-cover"
                dir="ltr"
                inputMode="numeric"
                value={estimatedCover}
                onChange={(e) => setEstimatedCover(normalizeNumericInput(e.target.value))}
                disabled={busy}
              />
            </div>
          </div>

          {validationError || error ? (
            <p className="text-xs text-destructive" role="alert">
              {validationError ?? error}
            </p>
          ) : null}

          <div className="flex gap-3 pt-1">
            <Button
              className="h-11 flex-1 rounded-full"
              disabled={busy}
              onClick={() => {
                const payload = buildPayload();
                if (!payload) {
                  setValidationError("برخی فیلدها نامعتبر است — لطفاً بررسی کنید");
                  return;
                }
                setValidationError(null);
                onSave(payload);
              }}
            >
              {busy ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </Button>
            <Button variant="outline" className="h-11 rounded-full px-5" onClick={onClose} disabled={busy}>
              انصراف
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
