import { NextResponse, type NextRequest } from "next/server";

/**
 * فقط مسیر جاری را به layout می‌رساند تا انسداد لایسنس بتواند
 * صفحات عمومی را ببندد ولی /admin را برای تمدید باز نگه دارد.
 * هیچ بررسی لایسنسی اینجا انجام نمی‌شود (Edge؛ بدون node:crypto).
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
