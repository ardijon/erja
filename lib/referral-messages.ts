/**
 * متن‌های آماده «معرفی به دوستان» — سه نقش از هم جدا هستند:
 * نماینده پیام را برای بیمه‌شده معرف می‌فرستد؛ معرف فقط متن آماده را
 * برای دوستش فوروارد می‌کند و لازم نیست چیزی را توضیح دهد.
 * هیچ متن آماده‌ای وعده پاداش نمی‌دهد و آمار یا نتیجه مشاوره کسی را لو نمی‌دهد.
 */

export function buildForwardMessage(input: {
  agentName: string;
  referralUrl: string;
}): string {
  const agent = input.agentName.trim() || "نماینده بیمه عمر";
  return [
    `سلام، من بیمه عمرم را با مشاوره ${agent} گرفتم و از راهنمایی‌شان راضی بودم.`,
    "اگر دوست داشتی بدانی تقریباً چقدر پوشش لازم داری، از این لینک می‌توانی حساب کنی و اگر خواستی درخواست مشاوره بدهی:",
    input.referralUrl,
  ].join("\n");
}

export function buildMessageToReferrer(input: {
  referrerName: string;
  agentName: string;
  referralUrl: string;
}): string {
  return [
    `سلام ${input.referrerName}، از اعتماد و همراهی‌تان سپاسگزارم.`,
    "این لینک معرفی شخصی شماست. متن آماده زیر را فقط برای کسی بفرستید که فکر می‌کنید به کارش می‌آید؛ لازم نیست چیزی را توضیح دهید:",
    "",
    buildForwardMessage(input),
  ].join("\n");
}

export function buildRatingRequestMessage(input: {
  referrerName: string;
  ratingUrl: string;
}): string {
  return [
    `سلام ${input.referrerName}، از اعتماد و همراهی‌تان سپاسگزارم.`,
    "اگر فرصت داشتید، تجربه‌تان از مشاوره را در این لینک کوتاه ثبت کنید تا بهتر خدمت‌رسانی کنیم:",
    input.ratingUrl,
  ].join("\n");
}

/** تشکر از معرف — بدون تعداد سرنخ، بدون نام یا نتیجه مشاوره هیچ‌کس */
export function buildThankReferrerMessage(input: { referrerName: string }): string {
  return `سلام ${input.referrerName}، از اینکه ما را به نزدیکانتان معرفی کردید صمیمانه سپاسگزارم. اعتماد شما برای ما ارزشمند است.`;
}

/** یادآوری ملایم — بدون آمار و بدون فشار */
export function buildGentleFollowUpMessage(input: {
  referrerName: string;
  agentName: string;
  referralUrl: string;
}): string {
  return [
    `سلام ${input.referrerName}، امیدوارم خوب باشید.`,
    "اگر کسی از نزدیکانتان درباره بیمه عمر سؤال داشت، متن آماده زیر را می‌توانید برایش بفرستید:",
    "",
    buildForwardMessage(input),
  ].join("\n");
}
