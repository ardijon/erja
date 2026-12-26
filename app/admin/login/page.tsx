import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { SealMark } from "@/components/shared/SealMark";

export const metadata: Metadata = {
  title: "ورود مدیریت",
  description: "ورود به پنل مدیریت",
};

export default function AdminLoginPage() {
  return (
    <div className="relative mx-auto flex min-h-[70dvh] w-full max-w-sm flex-col items-center justify-center px-4 py-10">
      <SealMark className="pointer-events-none absolute left-1/2 top-1/2 size-[26rem] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.05]" />
      <LoginForm />
    </div>
  );
}
