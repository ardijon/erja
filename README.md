This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## استقرار (Docker — بدون Railway)

ارجا روی سرور خود مالک (کنار رهیار، با سرویس و دیتابیس جدا) یا سرور مشتری
با لایسنس اجرا می‌شود. Railway/Vercel استفاده نمی‌شود.

```bash
cp .env.example .env   # مقادیر واقعی را پر کنید (POSTGRES_PASSWORD و رمزها)
docker compose up -d --build
```

- سرویس `db`: PostgreSQL 16 با Volume `pgdata`
- سرویس `app`: Next.js، پورت میزبان `APP_PORT` (پیش‌فرض 3100)،
  مایگریشن‌ها هنگام شروع با `prisma migrate deploy` اعمال می‌شوند
- عکس‌های آپلودشده در Volume `app-uploads` می‌مانند
- به‌روزرسانی: `git pull && docker compose up -d --build` (داده‌ها حفظ می‌شوند)

## لایسنس آفلاین (فروش به نماینده دیگر)

کلید دامنه‌دار با امضای HMAC، بدون نیاز به اینترنت. فقط با
`LICENSE_ENFORCE=1` فعال می‌شود؛ استقرار خود مالک بدون آن باز است.
هنگام انسداد، صفحات عمومی و APIهای عمومی بسته‌اند ولی `/admin` برای
تمدید باز می‌ماند و وضعیت لایسنس بالای داشبورد دیده می‌شود.

```bash
# روی سیستم فروشنده — راز فقط از env خوانده می‌شود، هرگز در آرگومان:
SELLER_LICENSING_SECRET=<secret> pnpm license:make -- --domain example.ir --customer "نام مشتری" --days 365
# پرونده کامل مشتری (env آماده + رمز ادمین یک‌بارمصرف):
SELLER_LICENSING_SECRET=<secret> pnpm customer:new -- --domain example.ir --customer "نام مشتری" --days 365
```

⚠ محدودیت امنیتی: بررسی امضا به `LICENSING_SECRET` روی سرور مشتری نیاز
دارد، پس مشتری فنی می‌تواند کلید جعلی بسازد. این لایسنس بازدارنده و
یادآور تمدید است، نه DRM قوی.
