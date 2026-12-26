import { redirect } from "next/navigation";

// /admin ورودی نماینده است؛ به داشبورد می‌رود و اگر وارد نشده باشد
// خود داشبورد به صفحه ورود هدایت می‌کند.
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
