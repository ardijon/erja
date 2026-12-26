"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, FileText, ShieldCheck, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SealMark } from "@/components/shared/SealMark";
import { calculateCoverage } from "@/lib/calculator";
import { formatCurrencyIRT, formatNumberFa, toEnglishDigits, normalizeNumericInput, toPersianDigits } from "@/lib/format";

function parseIrrInput(value: string): number | null {
  const ascii = toEnglishDigits(value).replace(/[,،\s٬]/g, "").trim();
  if (!ascii) return null;
  const n = Number(ascii);
  if (!Number.isFinite(n) || Number.isNaN(n)) return null;
  return Math.trunc(n);
}

// ─── اسکیماهای اعتبارسنجی هر قدم ───────────────────────────────────

const step1Schema = z.object({
  monthlyIncome: z.string().trim()
    .min(1, "لطفاً درآمد ماهانه را وارد کنید.")
    .refine((v) => parseIrrInput(v) !== null && (parseIrrInput(v) as number) >= 0,
      { message: "لطفاً درآمد ماهانه را به‌صورت عدد صحیح وارد کنید." }),
  dependents: z.string().trim()
    .min(1, "لطفاً تعداد افراد تحت تکفل را وارد کنید.")
    .refine((v) => {
      const n = parseIrrInput(v);
      return n !== null && Number.isInteger(n) && n >= 0 && n <= 20;
    }, { message: "تعداد افراد تحت تکفل باید عددی بین ۰ تا ۲۰ باشد." }),
  debt: z.string().trim().optional().refine(
    (v) => { if (!v || !v.trim()) return true; const n = parseIrrInput(v); return n !== null && n >= 0; },
    { message: "مبلغ بدهی را به‌صورت عدد صحیح وارد کنید یا خالی بگذارید." },
  ),
});

const step2Schema = z.object({
  currentCoverage: z.string().trim().optional().refine(
    (v) => { if (!v || !v.trim()) return true; const n = parseIrrInput(v); return n !== null && n >= 0; },
    { message: "مبلغ پوشش فعلی را به‌صورت عدد صحیح وارد کنید یا خالی بگذارید." },
  ),
  savings: z.string().trim().optional().refine(
    (v) => { if (!v || !v.trim()) return true; const n = parseIrrInput(v); return n !== null && n >= 0; },
    { message: "مبلغ پس‌انداز را به‌صورت عدد صحیح وارد کنید یا خالی بگذارید." },
  ),
  annualExpenses: z.string().trim().optional().refine(
    (v) => { if (!v || !v.trim()) return true; const n = parseIrrInput(v); return n !== null && n >= 0; },
    { message: "هزینه سالانه را به‌صورت عدد صحیح وارد کنید یا خالی بگذارید." },
  ),
});

const step3Schema = z.object({
  goalDescription: z.string().trim().max(500).optional(),
  leadName: z.string().trim().min(1, "نام و نام خانوادگی الزامی است.").max(200),
  leadPhone: z.string().trim().min(7, "شماره تماس الزامی است.").max(30),
  leadMessage: z.string().trim().max(2000).optional().or(z.literal("")),
});

type Step1Values = z.infer<typeof step1Schema>;
type Step2Values = z.infer<typeof step2Schema>;
type Step3Values = z.infer<typeof step3Schema>;

// ─── کامپوننت فیلد پولی ──────────────────────────────────────────────

function MoneyInput({
  id, field, placeholder, invalid,
}: {
  id: string;
  field: ReturnType<ReturnType<typeof useForm>["register"]>;
  placeholder: string;
  invalid: boolean;
}) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      placeholder={placeholder}
      dir="rtl"
      autoComplete="off"
      aria-invalid={invalid}
      {...field}
      onChange={(e) => {
        e.target.value = normalizeNumericInput(e.target.value);
        field.onChange(e);
      }}
    />
  );
}

// ─── کامپوننت اصلی ──────────────────────────────────────────────────

interface Props {
  title?: string;
  description?: string;
}

const STEPS = [
  { label: "اطلاعات پایه", icon: Users },
  { label: "پوشش و پس‌انداز", icon: FileText },
  { label: "هدف و ثبت نهایی", icon: Check },
] as const;

export default function NeedsDiscoveryForm({ title, description }: Props) {
  const [step, setStep] = React.useState(0);
  const [mode, setMode] = React.useState<"quick" | "detailed">("quick");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<{
    coverageGap: number;
    estimatedCover: number;
    breakdown: Record<string, number>;
  } | null>(null);
  const [calcError, setCalcError] = React.useState<string | null>(null);
  const [leadSuccess, setLeadSuccess] = React.useState(false);
  const [reportPath, setReportPath] = React.useState<string | null>(null);

  // مقادیر خام فرم (برای ارسال به API)
  const [rawValues, setRawValues] = React.useState({
    monthlyIncome: "",
    dependents: "",
    debt: "",
    currentCoverage: "",
    savings: "",
    annualExpenses: "",
    goalDescription: "",
  });

  const step1Form = useForm<Step1Values>({
    resolver: zodResolver(step1Schema),
    defaultValues: { monthlyIncome: rawValues.monthlyIncome, dependents: rawValues.dependents, debt: rawValues.debt },
    mode: "onSubmit",
  });

  const step2Form = useForm<Step2Values>({
    resolver: zodResolver(step2Schema),
    defaultValues: { currentCoverage: rawValues.currentCoverage, savings: rawValues.savings, annualExpenses: rawValues.annualExpenses },
    mode: "onSubmit",
  });

  const step3Form = useForm<Step3Values>({
    resolver: zodResolver(step3Schema),
    defaultValues: { goalDescription: rawValues.goalDescription, leadName: "", leadPhone: "", leadMessage: "" },
    mode: "onSubmit",
  });

  const watchedIncome = step1Form.watch("monthlyIncome");
  const watchedDependents = step1Form.watch("dependents");
  const watchedDebt = step1Form.watch("debt");
  const liveEstimate = React.useMemo(() => {
    const income = parseIrrInput(watchedIncome ?? "") ?? 0;
    if (income <= 0) return null;
    return calculateCoverage({
      monthlyIncome: income,
      dependents: Math.min(20, Math.max(0, Math.trunc(parseIrrInput(watchedDependents ?? "") ?? 0))),
      debt: watchedDebt?.trim() ? (parseIrrInput(watchedDebt) ?? 0) : 0,
    }).estimatedCover;
  }, [watchedIncome, watchedDependents, watchedDebt]);

  function goNext() {
    setStep((s) => Math.min(s + 1, 2));
  }

  function goPrev() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function onStep1Submit(values: Step1Values) {
    setRawValues((prev) => ({ ...prev, ...values }));
    goNext();
  }

  async function onStep2Submit(values: Step2Values) {
    setRawValues((prev) => ({ ...prev, ...values }));
    // محاسبه شکاف
    const s1 = step1Form.getValues();
    const income = parseIrrInput(s1.monthlyIncome) ?? 0;
    const dep = parseIrrInput(s1.dependents) ?? 0;
    const debtVal = s1.debt?.trim() ? (parseIrrInput(s1.debt) ?? 0) : 0;
    const currentCov = values.currentCoverage?.trim() ? (parseIrrInput(values.currentCoverage) ?? 0) : 0;
    const savingsVal = values.savings?.trim() ? (parseIrrInput(values.savings) ?? 0) : 0;
    const annualExp = values.annualExpenses?.trim() ? (parseIrrInput(values.annualExpenses) ?? 0) : 0;

    setLoading(true);
    setCalcError(null);
    try {
      const res = await fetch("/api/calculator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome: income,
          dependents: dep,
          debt: debtVal,
          currentCoverage: currentCov,
          savings: savingsVal,
          annualExpenses: annualExp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "خطا در محاسبه.");
      setResult(data);
      goNext();
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : "خطا در محاسبه.");
    } finally {
      setLoading(false);
    }
  }

  async function onStep3Submit(values: Step3Values) {
    if (!result) return;
    setLoading(true);
    const s1 = step1Form.getValues();
    const s2 = step2Form.getValues();
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.leadName.trim(),
          phone: values.leadPhone.trim(),
          monthlyIncome: parseIrrInput(s1.monthlyIncome) ?? 0,
          dependents: parseIrrInput(s1.dependents) ?? 0,
          debt: s1.debt?.trim() ? parseIrrInput(s1.debt) : 0,
          estimatedCover: result.estimatedCover,
          currentCoverage: s2.currentCoverage?.trim() ? parseIrrInput(s2.currentCoverage) : 0,
          savings: s2.savings?.trim() ? parseIrrInput(s2.savings) : 0,
          annualExpenses: s2.annualExpenses?.trim() ? parseIrrInput(s2.annualExpenses) : 0,
          goalDescription: values.goalDescription?.trim() || null,
          message: values.leadMessage?.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "ارسال ناموفق بود.");
      setLeadSuccess(true);
      setReportPath(typeof data.reportPath === "string" ? data.reportPath : null);
      step3Form.reset();
    } catch (err) {
      step3Form.setError("root", { message: err instanceof Error ? err.message : "خطا در ارسال." });
    } finally {
      setLoading(false);
    }
  }

  // ─── اسلایدر هم‌گام با فیلد عددی (الهام Ethos) ─────────────────────
  const incomeNum = parseIrrInput(watchedIncome ?? "") ?? 0;
  const dependentsNum = parseIrrInput(watchedDependents ?? "") ?? 0;

  function incomeField() {
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="monthlyIncome">درآمد ماهانه خالص (تومان)</Label>
        <MoneyInput
          id="monthlyIncome"
          field={step1Form.register("monthlyIncome")}
          placeholder={`مثال: ${formatNumberFa(15000000)}`}
          invalid={!!step1Form.formState.errors.monthlyIncome}
        />
        <input
          type="range"
          min={0}
          max={200_000_000}
          step={1_000_000}
          value={Math.min(200_000_000, Math.max(0, incomeNum))}
          aria-label="اسلایدر درآمد ماهانه"
          aria-valuetext={formatCurrencyIRT(Math.min(200_000_000, Math.max(0, incomeNum)))}
          className="w-full accent-primary"
          onChange={(e) =>
            step1Form.setValue("monthlyIncome", formatNumberFa(Number(e.target.value)), {
              shouldValidate: false,
              shouldDirty: true,
            })
          }
        />
        <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden>
          <span>{formatNumberFa(0)}</span>
          <span>{formatNumberFa(200_000_000)} تومان</span>
        </div>
        {step1Form.formState.errors.monthlyIncome && (
          <p role="alert" className="text-xs text-destructive">{step1Form.formState.errors.monthlyIncome.message}</p>
        )}
      </div>
    );
  }

  function dependentsField() {
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="dependents">چند نفر از مخارج‌شان به شما وابسته است؟</Label>
        <Input
          id="dependents"
          inputMode="numeric"
          placeholder="تعداد افراد (شامل فرزند، پدر، مادر...)"
          dir="rtl"
          autoComplete="off"
          aria-invalid={!!step1Form.formState.errors.dependents}
          {...step1Form.register("dependents")}
        />
        <input
          type="range"
          min={0}
          max={10}
          step={1}
          value={Math.min(10, Math.max(0, dependentsNum))}
          aria-label="اسلایدر تعداد افراد وابسته"
          aria-valuetext={`${formatNumberFa(Math.min(10, Math.max(0, dependentsNum)))} نفر`}
          className="w-full accent-primary"
          onChange={(e) =>
            step1Form.setValue("dependents", formatNumberFa(Number(e.target.value)), {
              shouldValidate: false,
              shouldDirty: true,
            })
          }
        />
        <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden>
          <span>{formatNumberFa(0)} نفر</span>
          <span>{formatNumberFa(10)} نفر</span>
        </div>
        {step1Form.formState.errors.dependents && (
          <p role="alert" className="text-xs text-destructive">{step1Form.formState.errors.dependents.message}</p>
        )}
      </div>
    );
  }

  // برآورد سریع → ادامه محاسبه دقیق با همان مقادیر (پیش‌پرشده)
  async function quickToDetailed() {
    const ok = await step1Form.trigger(["monthlyIncome", "dependents"]);
    if (!ok) return;
    setRawValues((prev) => ({ ...prev, ...step1Form.getValues() }));
    setMode("detailed");
    setStep(1);
  }

  // برآورد سریع → درخواست مشاوره: محاسبه سمت سرور و رفتن به قدم تماس
  async function quickToConsultation() {
    const ok = await step1Form.trigger(["monthlyIncome", "dependents"]);
    if (!ok) return;
    const s1 = step1Form.getValues();
    setLoading(true);
    setCalcError(null);
    try {
      const res = await fetch("/api/calculator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome: parseIrrInput(s1.monthlyIncome) ?? 0,
          dependents: parseIrrInput(s1.dependents) ?? 0,
          debt: 0,
          currentCoverage: 0,
          savings: 0,
          annualExpenses: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "خطا در محاسبه.");
      setResult(data);
      setMode("detailed");
      setStep(2);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : "خطا در محاسبه.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="calculator" aria-labelledby="calculator-heading" className="flex flex-col gap-4 rounded-xl border border-primary/10 bg-card p-4 sm:p-6">
      {/* انتخاب حالت: برآورد سریع / محاسبه دقیق */}
      <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1" role="tablist" aria-label="حالت محاسبه">
        {(
          [
            { key: "quick", label: "برآورد سریع" },
            { key: "detailed", label: "محاسبه دقیق" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={mode === t.key}
            onClick={() => setMode(t.key)}
            className={`rounded-full py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              mode === t.key
                ? "bg-card text-primary-strong shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Progress bar */}
      {mode === "detailed" && (
      <div className="flex items-center gap-2" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={3}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s.label}>
            <div className={`flex items-center gap-1.5 text-xs font-medium ${i <= step ? "text-primary" : "text-muted-foreground"}`}>
              <div className={`flex size-6 items-center justify-center rounded-full border text-[10px] ${
                i < step ? "border-primary bg-primary text-primary-foreground" :
                i === step ? "border-primary bg-primary/10 text-primary" :
                "border-border bg-muted text-muted-foreground"
              }`}>
                {i < step ? <Check className="size-3" /> : i + 1}
              </div>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-primary" : "bg-border"}`} />}
          </React.Fragment>
        ))}
      </div>

      )}
      {mode === "detailed" && (
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
          style={{ width: `${((step + 1) / 3) * 100}%` }}
        />
      </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle id="calculator-heading" className="flex items-center gap-2 text-base">
            <SealMark className="size-6 opacity-15" />
            {title || "برآورد نیاز بیمه عمر خانواده شما"}
          </CardTitle>
          <CardDescription className="leading-6">
            {description || "اطلاعات زیر کمک می‌کند تا شکاف پوشش بیمه شما به‌دقت محاسبه شود."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {/* برآورد سریع: فقط درآمد و وابسته‌ها */}
          {mode === "quick" && (
            <div className="flex flex-col gap-5">
              {incomeField()}
              {dependentsField()}
              <div className="rounded-2xl bg-secondary px-4 py-3 text-center" aria-live="polite">
                <p className="text-xs text-muted-foreground">برآورد اولیه پوشش لازم</p>
                <p className="tnum text-xl font-black">
                  {liveEstimate ? `${formatNumberFa(liveEstimate)} تومان` : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                  برآورد سریع است؛ محاسبه دقیق، پوشش فعلی و پس‌انداز شما را هم کم می‌کند.
                </p>
              </div>
              {calcError && <p role="alert" className="text-sm text-destructive">{calcError}</p>}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" onClick={quickToDetailed} className="flex-1 rounded-full py-6 shadow-md shadow-primary/20">
                  محاسبه دقیق شکاف
                  <ArrowLeft className="me-1 size-4" />
                </Button>
                <Button type="button" variant="outline" disabled={loading} onClick={quickToConsultation} className="flex-1 rounded-full py-6">
                  {loading ? "در حال محاسبه..." : "درخواست مشاوره"}
                </Button>
              </div>
            </div>
          )}

          {/* قدم ۱: اطلاعات پایه */}
          {mode === "detailed" && step === 0 && (
            <form onSubmit={step1Form.handleSubmit(onStep1Submit)} className="flex flex-col gap-5" noValidate>
              {incomeField()}

              {dependentsField()}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="debt">وام‌ها و اقساط معوق (تومان — اختیاری)</Label>
                <MoneyInput
                  id="debt"
                  field={step1Form.register("debt")}
                  placeholder={`مثال: ${formatNumberFa(50000000)}`}
                  invalid={!!step1Form.formState.errors.debt}
                />
                {step1Form.formState.errors.debt && (
                  <p role="alert" className="text-xs text-destructive">{step1Form.formState.errors.debt.message}</p>
                )}
              </div>

              <div className="rounded-2xl bg-secondary px-4 py-3 text-center" aria-live="polite">
                <p className="text-xs text-muted-foreground">برآورد اولیه پوشش لازم</p>
                <p className="tnum text-xl font-black">
                  {liveEstimate ? `${formatNumberFa(liveEstimate)} تومان` : "—"}
                </p>
              </div>

              <Button type="submit" className="sticky bottom-24 w-full rounded-full py-6 shadow-md shadow-primary/20 md:static">
                مرحله بعد
                <ArrowLeft className="me-1 size-4" />
              </Button>
            </form>
          )}

          {/* قدم ۲: پوشش و پس‌انداز */}
          {mode === "detailed" && step === 1 && (
            <form onSubmit={step2Form.handleSubmit(onStep2Submit)} className="flex flex-col gap-5" noValidate>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="currentCoverage">پوشش بیمه عمر فعلی (تومان)</Label>
                <MoneyInput
                  id="currentCoverage"
                  field={step2Form.register("currentCoverage")}
                  placeholder={`مثال: ${formatNumberFa(200000000)}`}
                  invalid={!!step2Form.formState.errors.currentCoverage}
                />
                <p className="text-xs text-muted-foreground">اگر بیمه عمر فعالی دارید مبلغ تقریبی پوشش فوت را وارد کنید</p>
                {step2Form.formState.errors.currentCoverage && (
                  <p role="alert" className="text-xs text-destructive">{step2Form.formState.errors.currentCoverage.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="savings">پس‌انداز و سرمایه‌گذاری (تومان)</Label>
                <MoneyInput
                  id="savings"
                  field={step2Form.register("savings")}
                  placeholder={`مثال: ${formatNumberFa(100000000)}`}
                  invalid={!!step2Form.formState.errors.savings}
                />
                <p className="text-xs text-muted-foreground">مجموع پس‌انداز نقدی، سپرده‌ها، و سرمایه‌گذاری‌های قابل نقد</p>
                {step2Form.formState.errors.savings && (
                  <p role="alert" className="text-xs text-destructive">{step2Form.formState.errors.savings.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="annualExpenses">هزینه سالانه زندگی (تومان — اختیاری)</Label>
                <MoneyInput
                  id="annualExpenses"
                  field={step2Form.register("annualExpenses")}
                  placeholder={`مثال: ${formatNumberFa(180000000)}`}
                  invalid={!!step2Form.formState.errors.annualExpenses}
                />
                <p className="text-xs text-muted-foreground">اجاره، خوراک، تحصیل، درمان و سایر هزینه‌های ثابت سالانه. اگر خالی بگذارید از درآمد ماهانه تخمین زده می‌شود.</p>
                {step2Form.formState.errors.annualExpenses && (
                  <p role="alert" className="text-xs text-destructive">{step2Form.formState.errors.annualExpenses.message}</p>
                )}
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={goPrev} className="flex-1">
                  <ArrowRight className="ms-1 size-4" />
                  مرحله قبل
                </Button>
                <Button type="submit" disabled={loading} className="flex-1 shadow-md shadow-primary/20">
                  {loading ? "در حال محاسبه..." : "محاسبه شکاف پوشش"}
                </Button>
              </div>

              {calcError && <p role="alert" className="text-sm text-destructive">{calcError}</p>}
            </form>
          )}

          {/* قدم ۳: هدف + ثبت نهایی */}
          {mode === "detailed" && step === 2 && (
            <>
              {result && (
                <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-4">
                  <p className="text-xs font-medium text-primary-strong">شکاف پوشش بیمه عمر شما</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                    اگر اتفاقی برایتان بیفتد، این مبلغ برای تأمین زندگی خانواده‌تان کم دارید
                  </p>
                  <p className="mt-2 text-2xl font-bold">{result.coverageGap > 0 ? formatCurrencyIRT(result.coverageGap) : "شکافی ندارید"}</p>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">
                    پوشش پیشنهادی: <span className="font-bold text-primary-strong">{formatCurrencyIRT(result.estimatedCover)}</span>
                  </p>
                  <div className="mt-3 border-t border-primary/10 pt-3">
                    <p className="text-[11px] leading-5 text-muted-foreground">
                      <span className="font-medium">یعنی چه؟</span>{" "}
                      اگر درآمد سالانه خانواده × ۱۰ سال را در نظر بگیریم و پوشش بیمه فعلی و پس‌انداز را از آن کم کنیم،
                      این عدد باقی می‌ماند. بیمه عمر این شکاف را پر می‌کند تا خانواده در صورت نبود شما دچار مشکل مالی نشود.
                    </p>
                  </div>
                  <p className="mt-2 text-center text-[10px] leading-5 text-muted-foreground/70">
                    فرمول: هزینه سالانه × ۱۰ سال + سهم وابستگان + بدهی − پوشش فعلی − پس‌انداز
                  </p>
                </div>
              )}

              <form onSubmit={step3Form.handleSubmit(onStep3Submit)} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="goalDescription">هدف ده‌ساله شما از بیمه عمر چیست؟ (اختیاری)</Label>
                  <textarea
                    id="goalDescription"
                    placeholder="مثلاً: تأمین هزینه تحصیل فرزندان، بازنشستگی، تأمین مسکن..."
                    rows={3}
                    className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    {...step3Form.register("goalDescription")}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    چه برنامه‌ای برای آینده مالی خانواده دارید؟ این اطلاعات کمک می‌کند مشاوره دقیق‌تری دریافت کنید.
                  </p>
                </div>

                <div className="border-t pt-4">
                  <p className="mb-1 text-sm font-medium">اطلاعات تماس برای دریافت گزارش</p>
                  <p className="mb-3 text-[11px] text-muted-foreground">
                    بعد از ثبت، لینک گزارش تحلیلی شکاف پوشش همین‌جا به شما نشان داده می‌شود.
                  </p>

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="leadName">نام و نام خانوادگی</Label>
                      <Input
                        id="leadName"
                        placeholder="نام شما"
                        aria-invalid={!!step3Form.formState.errors.leadName}
                        {...step3Form.register("leadName")}
                      />
                      {step3Form.formState.errors.leadName && (
                        <p role="alert" className="text-xs text-destructive">{step3Form.formState.errors.leadName.message}</p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="leadPhone">شماره تماس</Label>
                      <Input
                        id="leadPhone"
                        inputMode="tel"
                        placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                        dir="ltr"
                        className="text-right"
                        aria-invalid={!!step3Form.formState.errors.leadPhone}
                        {...step3Form.register("leadPhone")}
                      />
                      {step3Form.formState.errors.leadPhone && (
                        <p role="alert" className="text-xs text-destructive">{step3Form.formState.errors.leadPhone.message}</p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="leadMessage">پیام (اختیاری)</Label>
                      <textarea
                        id="leadMessage"
                        placeholder="توضیح کوتاه درباره نیاز شما"
                        rows={3}
                        className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        {...step3Form.register("leadMessage")}
                      />
                    </div>
                  </div>
                </div>

                {step3Form.formState.errors.root && (
                  <p role="alert" className="text-sm text-destructive">{step3Form.formState.errors.root.message}</p>
                )}
                {leadSuccess && reportPath && (
                  <Button asChild variant="outline" className="w-full">
                    <a href={reportPath} target="_blank" rel="noreferrer">
                      مشاهده گزارش شکاف پوشش من
                    </a>
                  </Button>
                )}
                {leadSuccess && (
                  <p role="status" className="text-sm text-success">
                    درخواست شما با موفقیت ثبت شد.
                  </p>
                )}

                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={goPrev} className="flex-1">
                    <ArrowRight className="ms-1 size-4" />
                    مرحله قبل
                  </Button>
                  <Button type="submit" disabled={loading || leadSuccess} className="flex-1 shadow-md shadow-primary/20">
                    {loading ? "در حال ارسال..." : "دریافت گزارش تحلیلی"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </CardContent>
      </Card>
      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <ShieldCheck className="size-4 text-success" aria-hidden />
        اطلاعات شما فقط برای مشاوره استفاده می‌شود و به هیچ‌کس داده نمی‌شود.
        {mode === "detailed" ? <> قدم {toPersianDigits(step + 1)} از {toPersianDigits(3)}</> : null}
      </p>
    </section>
  );
}
