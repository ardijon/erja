-- معرفی به دوستان: شماره معرف، پیوند بیمه‌شده به پروفایل معرف و درخواست لینک
ALTER TABLE "Referrer" ADD COLUMN "phone" TEXT;
ALTER TABLE "Referrer" ADD COLUMN "sourceLeadId" TEXT;

CREATE UNIQUE INDEX "Referrer_sourceLeadId_key" ON "Referrer"("sourceLeadId");
CREATE INDEX "Referrer_phone_idx" ON "Referrer"("phone");

ALTER TABLE "Referrer"
  ADD CONSTRAINT "Referrer_sourceLeadId_fkey"
  FOREIGN KEY ("sourceLeadId") REFERENCES "Lead"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ReferralRequest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "referrerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferralRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReferralRequest_status_idx" ON "ReferralRequest"("status");
CREATE INDEX "ReferralRequest_phone_idx" ON "ReferralRequest"("phone");
CREATE INDEX "ReferralRequest_createdAt_idx" ON "ReferralRequest"("createdAt");

ALTER TABLE "ReferralRequest"
  ADD CONSTRAINT "ReferralRequest_referrerId_fkey"
  FOREIGN KEY ("referrerId") REFERENCES "Referrer"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- متن قدیمی و گنگ کارت ارجاع، اگر دست‌نخورده مانده، با متن روشن جایگزین شود
UPDATE "SiteContent"
SET "referralTitle" = 'بیمه‌شده ما هستید؟',
    "referralDesc" = 'اگر از مشاوره‌تان راضی بودید، لینک معرفی شخصی‌تان را بگیرید و فقط برای کسی بفرستید که فکر می‌کنید به کارش می‌آید.'
WHERE "referralTitle" = 'لینک اختصاصی ارجاع شما را دارید؟';
