# DESIGN.md — Ardalan Agent Site

## 1. Tool segregation (strict)
- **shadcn/ui (Radix primitives)** owns: components (button, card, dialog, accordion, table, input), typography scale, color tokens, dark/light theme values, spacing scale for component internals.
- **Tailwind CSS** is used ONLY for: layout (flex/grid), page-level spacing/margins between blocks, responsive breakpoints. Never set a color or font-size utility class where a design-token/shadcn variant already exists.

## 2. RTL & localization
- `<html lang="fa" dir="rtl">` set once in `app/layout.tsx`. No per-component `dir` overrides.
- Use logical CSS properties everywhere: `margin-inline-start/end`, `padding-inline-*`, `inset-inline-*` — never `margin-left/right`. Tailwind's logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`) are mandatory instead of `ml-*`/`mr-*`/`pl-*`/`pr-*`.
- All numerals in user-facing copy (stats, prices, phone) rendered as Persian digits via a single `toPersianDigits()` helper in `/lib` — never format numbers ad hoc in components.
- Single language (Persian) — no i18n framework needed. Do not add `next-intl` or similar; it's unnecessary weight for a single-language site.

## 3. Typography & font
- Vazirmatn, self-hosted, loaded once via `next/font/local` in `app/layout.tsx`, exposed as a CSS variable (`--font-vazirmatn`) and applied at the `<body>` level. No other font.

## 4. Theming
- Dark/light via `next-themes`, class strategy (`class="dark"` on `<html>`), toggle persisted in `localStorage`. Tokens defined as CSS variables in `globals.css` under `:root` and `.dark` — shadcn's default token naming (`--background`, `--foreground`, `--primary`, etc.), no custom renaming.
- Default theme: light. Toggle lives in the header on every page (`components/shared/ThemeToggle.tsx`).

### 4.1 Palette — «مهر اعتماد» (Seal of Trust)
Derived from the life-insurance subject itself, not default SaaS hues: dark pine green (stability, long-term commitment) on warm paper ground, with a single bronze accent like a seal on a formal document. Deliberately avoids both the warm-cream+terracotta AI cliché and black+neon fintech cliché.

Rationale:
- RTL + personal trust: the site revolves around trust in one named agent (not a big brand), so warm human tones beat cold corporate blue.
- Bronze instead of red/orange for CTAs («شروع مشاوره», «افزودن به مخاطبین») — conveys assurance and formality, not sales urgency.
- Soft green carries **meaning only** (satisfaction score, "تماس گرفته شد" status in admin, trust ticks) — never decoration.
- No heavy card shadows: hairline borders (per §1) — the feel of a formal document/office, not a card-app. `Card` uses `border` with no `shadow-*`.

Token table (implemented in `globals.css`):

| Token | Light | Dark |
|---|---|---|
| `--background` | `#FBF8F2` | `#10201C` |
| `--card` | `#FFFFFF` | `#172B25` |
| `--foreground` | `#16302B` | `#EDE7DA` |
| `--muted-foreground` | `#6B7570` | `#8FA39B` |
| `--primary` (CTA bronze) | `#C98A3B` | `#D9A24B` |
| `--success` (approval only) | `#4F7A6B` | `#6FA08D` |
| `--border` / `--input` | `#D9D2C3` | `#28433C` |
| `--pine` (stats band / photo frame) | `#17352B` | `#0C1D17` |
| `--pine-foreground` | `#F3ECDC` | `#EDE7DA` |

- Typography variety comes from Vazirmatn weights only (400 body, 500–600 headings/stats) — no second font (stack lock in AGENTS.md §1).
- All user-facing numbers use Persian digits **with the Persian thousands separator «٬»** via `formatNumberFa()` / `formatCurrencyIRT()` in `lib/format.ts` — never `toLocaleString("fa-IR")` ad hoc in components.
- **Currency standard: تومان (IRT) end-to-end** — user input, calculator constants, DB storage, and display are all Toman (since formula v2-2026-08-irt). Never re-introduce ریال or a mid-pipeline conversion. Money input fields format live while typing via `normalizeNumericInput()` (Persian digits + «٬»), and stored values are always read back through `parseIrrInput`-style normalization.

## 5. Page-level design intent

**Home (`/`)** — single scrolling page (redesign approved 2026-12-26): two-column hero (kicker name·title·years, trust proof above headline — 5 stars + satisfaction + insured count from SiteContent, large headline, bio, primary CTA to `#calculator` + ghost digital-card CTA; agent photo large rounded with floating satisfaction chip, SealMark fallback when photo is the placeholder) → dark pine stats band with count-up (insured, years, satisfaction; reduced-motion safe, tabular numbers) → Needs Discovery form (Ethos-inspired: «برآورد سریع / محاسبه دقیق» toggle — quick asks only income+dependents, then continues prefilled into detailed or jumps to consultation contact step; income/dependents sliders synced both ways with numeric inputs; animated progress bar in detailed mode, live estimate while typing, privacy line with shield, sticky mobile CTA). Gap report shows a CSS bar chart (پوشش لازم vs پوشش فعلی+پس‌انداز, gap in bronze, print-color-adjust exact) → «معرفی به دوستان» prominent band → FAQ preview → Footer. Sections reveal subtly on scroll (IntersectionObserver, reduced-motion safe). Bronze is reserved for the primary CTA and key numbers; pine green is the structural color.

**Site header (public pages)** — sticky, translucent, blurred. Desktop: name, nav (خانه، کارت دیجیتال، پرسش‌های پرتکرار), theme toggle, «مشاوره رایگان» CTA scrolling to the calculator. No admin lock icon on public pages — admin is reached by direct `/admin` path only. Mobile: no hamburger; a bottom navigation bar (خانه، کارت دیجیتال، raised center call button, پرسش‌ها، واتساپ) with safe-area padding, hidden on `/card`, `/admin`, `/r`, `/ref`.

**Digital Card (`/card`)** — redesigned 2026-12-26 (owner-approved, Blinq/HiHello-style): one centered dark-pine card (max-width mobile-first, seal watermark, bronze accents): large photo with bronze ring (SealMark fallback when placeholder), name, title, short bio, stats row (insured/years/satisfaction), icon row for configured channels only (call/WhatsApp/Telegram/Eitaa/Rubika), prominent «افزودن به مخاطبین» (`/api/vcard`) with user-plus icon, then two equal translucent action tiles with bronze icon chips: share (Web Share, copy-link fallback) and «محاسبه پوشش من» (`/#calculator`); small QR with download. This is the page a QR scan lands on — it must render meaningfully in under 1s on a mid-range Android phone.

**FAQ (`/faq`)** — search box (client-side filter over question+answer, Arabic ی/ک normalized) + category chips filter a smoothly animated accordion. Bottom pine CTA «جوابم را نگرفتم» → homepage calculator / WhatsApp. Homepage shows a teaser of the top 5 DB FAQ items with «همه پرسش‌ها» link to `/faq`. All content pre-written (`/content/faq.ts` / DB) — never AI-generated. A persistent note above the list states answers are written and approved by the agent, not AI-generated — this is a trust/compliance signal, keep it visible, don't bury it in a tooltip.

**Referral landing (`/r/[code]` → `/ref/[code]`)** — sets the signed attribution cookie server-side (latest explicit link wins, 30-day attribution window; the link itself does not expire), then shows who introduced the friend, the privacy assurance that the referrer learns nothing about their finances or consultation result, one calculator CTA, and a «بدون معرفی ادامه می‌دهم» clear action. Invalid code: generic welcome without attribution.

**Admin login (`/admin/login`)** — single password field, no username, no "forgot password" flow (agent resets via env var + redeploy).

**Admin dashboard (`/admin/dashboard`)** — «معرفی به دوستان» block first: create an insured's introduction link (name + phone), approve link requests from insureds, act on fresh high ratings, and send ready messages with labeled buttons (copy/share/WhatsApp/Telegram/preview/QR). Referrer rows show plain-language results («۳ درخواست مشاوره، ۱ بیمه‌نامه») — no code/click/conversion columns and no icon-only actions. Policy issuance prompts a thank-you to the original referrer and the new insured's own introduction message. Leads table below. No charts needed at this scale — plain tables.

## 6. States to design for every data-driven component
Loading skeleton, empty state (e.g., zero referrers yet), and error state (form submit failure) — use shadcn `Skeleton` and a shared `EmptyState` component; don't leave any list/table without all three.
