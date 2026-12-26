import { normalizePhoneDigits } from "./whatsapp";

/** شماره موبایل ایرانی را به شکل 09xxxxxxxxx برمی‌گرداند؛ نامعتبر یعنی null */
export function normalizeIranianMobile(raw: string): string | null {
  let digits = normalizePhoneDigits(raw);
  if (digits.startsWith("0098")) digits = digits.slice(4);
  else if (digits.startsWith("98") && digits.length === 12) digits = digits.slice(2);
  if (/^9\d{9}$/.test(digits)) digits = `0${digits}`;
  return /^09\d{9}$/.test(digits) ? digits : null;
}
