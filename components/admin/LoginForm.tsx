"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FloatingField } from "@/components/admin/FloatingField";
import { SealMark } from "@/components/shared/SealMark";
import { LogIn } from "lucide-react";

const loginSchema = z.object({
  password: z.string().trim().min(1, "لطفاً رمز عبور را وارد کنید."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { password: "" },
  });

  async function onSubmit(values: LoginValues) {
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: values.password }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        if (res.status === 401) {
          form.setError("root", { message: "رمز عبور نادرست است." });
          return;
        }
        if (res.status === 429) {
          const msg = typeof data.error === "string" ? data.error : "تعداد تلاش‌ها زیاد است";
          form.setError("root", { message: msg });
          return;
        }
        const msg = typeof data.error === "string" ? data.error : "خطا در ورود. لطفاً دوباره تلاش کنید.";
        form.setError("root", { message: msg });
        return;
      }

      router.push("/admin/dashboard");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "خطا در ورود.";
      form.setError("root", { message: msg });
    }
  }

  return (
    <Card className="relative w-full max-w-sm overflow-hidden rounded-3xl border-pine bg-pine text-pine-foreground shadow-[0_24px_48px_-24px_rgb(23_53_43/0.55)]">
      <SealMark className="pointer-events-none absolute -end-10 -top-10 size-44 opacity-[0.08]" />
      <CardHeader className="relative items-center gap-2 pt-8 text-center">
        <span className="flex size-16 items-center justify-center rounded-full border border-primary/40 bg-pine-foreground/[0.06]">
          <SealMark className="size-11" />
        </span>
        <CardTitle className="text-lg">پنل مدیریت</CardTitle>
        <CardDescription className="leading-6 text-pine-foreground/70">
          برای ورود، رمز عبور را وارد کنید.
        </CardDescription>
      </CardHeader>
      <CardContent className="relative pb-8">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 [&_label]:text-pine-foreground/80" noValidate>
          <div className="flex flex-col gap-1.5">
            <FloatingField
              label="رمز عبور"
              id="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              className="border-pine-foreground/25 bg-pine-foreground/[0.07] text-pine-foreground shadow-none hover:border-primary/60 focus-visible:border-primary"
              autoFocus
              aria-invalid={!!form.formState.errors.password}
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p role="alert" className="text-xs text-pine-foreground/85">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          {form.formState.errors.root ? (
            <p role="alert" className="rounded-xl bg-destructive/25 px-3 py-2 text-sm leading-6 text-pine-foreground">
              {form.formState.errors.root.message}
            </p>
          ) : null}

          <Button type="submit" disabled={form.formState.isSubmitting} className="h-11 w-full rounded-full shadow-md shadow-primary/25">
            <LogIn className="size-4" aria-hidden />
            {form.formState.isSubmitting ? "در حال ورود..." : "ورود"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default LoginForm;
