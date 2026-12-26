FROM node:20-alpine

# openssl برای موتور Prisma روی Alpine لازم است
RUN apk add --no-cache openssl \
  && corepack enable \
  && corepack prepare pnpm@8.15.9 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm prisma generate

# مقادیر ساختگی فقط برای عبور اعتبارسنجی env هنگام build؛
# مقادیر واقعی در زمان اجرا از .env / docker compose می‌آیند.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    ADMIN_PASSWORD_HASH="build-placeholder" \
    WHATSAPP_NUMBER="989123456789" \
    SITE_DOMAIN="localhost" \
    SESSION_SECRET="build-placeholder-secret-32-chars-min" \
    pnpm run build

EXPOSE 3000

# مایگریشن‌های PostgreSQL (prisma/migrations) هنگام شروع اعمال می‌شوند.
CMD ["sh", "-c", "pnpm prisma migrate deploy && pnpm start"]
