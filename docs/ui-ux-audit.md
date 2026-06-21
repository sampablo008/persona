# Persona — UI/UX Audit & Remediation Report

**Date:** 2026-06-21
**Scope:** Web app (Next.js 16 + Tailwind v4), all surfaces — marketing, auth, inbox, admin, settings.
**Verdict:** The app is *structurally* sound (good component decomposition, dark mode, responsive grids) but *visually generic and inconsistent*. It reads like un-themed boilerplate, not a product. No design system, leftover Create-Next-App CSS, ad-hoc color usage, accessibility gaps. This is fixable without rewriting features — almost entirely a theming + token + polish pass.

---

## 1. Root-cause problems (why it "looks bad")

### 1.1 — Leftover boilerplate fights the real styling (CRITICAL)
[src/app/globals.css](../src/app/globals.css) is the default Create-Next-App file and actively conflicts with the app:

- Declares `--font-geist-sans` / `--font-geist-mono`, but [layout.tsx](../src/app/layout.tsx#L6) loads **Inter** as `--font-inter`. The Geist vars are never set → dead.
- `body { font-family: Arial, Helvetica, sans-serif; }` **overrides Inter entirely.** The whole app is rendering in Arial, not the font that was imported. This alone makes everything look cheap.
- Defines `--background`/`--foreground` tokens that nothing uses (the app hardcodes `bg-zinc-50` etc. in [layout.tsx](../src/app/layout.tsx#L17)).
- Dark mode is driven by `@media (prefers-color-scheme: dark)` in CSS **and** by Tailwind `dark:` class variants in components. Tailwind v4 defaults `dark:` to the same media query, so it currently works — but there is **no manual theme toggle**, and the two systems are not unified. Any future toggle will break.

**Impact:** wrong font everywhere, two competing color systems, dead tokens.

### 1.2 — No design system / semantic tokens (CRITICAL)
Colors are raw Tailwind scales scattered across files with no central definition:

| Purpose | What's used today | Where |
|---|---|---|
| Primary CTA | `bg-zinc-900` (generic black) | [page.tsx](../src/app/page.tsx#L26), [LoginForm](../src/components/auth/LoginForm.tsx) |
| Send / success | `bg-emerald-600` | [MessageComposer](../src/components/inbox/MessageComposer.tsx), [MessageBubble](../src/components/inbox/MessageBubble.tsx) |
| Links | `text-blue-600` | [login/page.tsx](../src/app/(auth)/login/page.tsx) |
| Reply-target ring | `ring-violet-400` | [MessageBubble](../src/components/inbox/MessageBubble.tsx) |
| Warnings | `bg-amber-50` | [InboxView](../src/components/inbox/InboxView.tsx) |
| Errors | `bg-red-50` / `bg-red-600` | LoginForm, Toast |

There is **no brand color**. Primary action is plain black, the "brand" accent is emerald (borrowed from WhatsApp green), links are a different blue, focus rings a third violet. Nothing ties together. Changing the brand means editing dozens of files.

### 1.3 — Typography has no system
Single font (Inter, and even that is suppressed by Arial — see 1.1). No type scale, no heading/body pairing, no weight discipline. Headings are just `text-3xl font-semibold` / `text-2xl font-semibold` — sizes picked per-page, not from a scale.

### 1.4 — Accessibility gaps (CRITICAL)
- **No visible focus states anywhere.** Zero `focus-visible:` utilities in the codebase. Keyboard users see nothing. (Quick Ref §1 `focus-states`.)
- **Emoji as functional icons:** message status uses `✓` / `✓✓` / `…` / `!` text glyphs ([MessageBubble](../src/components/inbox/MessageBubble.tsx#L13-L26)). Font-dependent, inconsistent, not labeled. (Rule `no-emoji-icons`.)
- **Color-/glyph-only meaning:** "read" and "delivered" both render `✓✓` — distinguished only by color (`text-emerald-100`), which colorblind users cannot tell apart and screen readers cannot announce. (Rule `color-not-only`.)
- **Touch targets too small:** reply button is `p-1.5` around a `h-3.5` icon ≈ 24px, well under the 44px minimum ([MessageBubble](../src/components/inbox/MessageBubble.tsx)). Needs `hitSlop`/padding.
- Status glyphs have no `aria-label`; screen readers read raw "✓✓".

### 1.5 — Generic, flat visual language
- Everything is `shadow-sm` + `border-zinc-200` + `rounded-md/xl`. No elevation scale, no depth hierarchy — cards, modals, nav all sit at the same visual level.
- Marketing/home page ([page.tsx](../src/app/page.tsx)) is a bare heading + two buttons. No hero, no product proof, no personality.
- Empty states are single gray sentences ([InboxView](../src/components/inbox/InboxView.tsx)). Loading states are plain `"Loading…"` text instead of skeletons (a `LoadingSkeleton` component exists but isn't used consistently).
- Inconsistent radii (`rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`) and inconsistent spacing increments picked ad hoc.

---

## 2. Recommended design system

Generated for this product type (WhatsApp AI inbox / B2B communication SaaS). **Style: Minimalism / Swiss** — correct for a professional operator tool: clean, high-contrast, grid-based, WCAG-AAA capable, fast.

### 2.1 — Color tokens (define once in `globals.css` via `@theme`)
| Role | Light | Dark | Token |
|---|---|---|---|
| Primary | `#2563EB` | `#3B82F6` | `--color-primary` |
| On-primary | `#FFFFFF` | `#FFFFFF` | `--color-on-primary` |
| Accent (send/WA) | `#059669` | `#10B981` | `--color-accent` |
| Background | `#F8FAFC` | `#0A0A0A` | `--color-background` |
| Surface (cards) | `#FFFFFF` | `#18181B` | `--color-surface` |
| Foreground | `#0F172A` | `#EDEDED` | `--color-foreground` |
| Muted text | `#64748B` | `#A1A1AA` | `--color-muted-fg` |
| Border | `#E4ECFC` | `#27272A` | `--color-border` |
| Success | `#059669` | `#10B981` | `--color-success` |
| Warning | `#D97706` | `#F59E0B` | `--color-warning` |
| Destructive | `#DC2626` | `#EF4444` | `--color-destructive` |
| Ring (focus) | `#2563EB` | `#3B82F6` | `--color-ring` |

**Decision:** Primary = professional blue (CTAs, links, focus, active nav). Accent = green reserved *only* for the WhatsApp send action and "connected/success" — keeps the WhatsApp association without making the whole UI green. Drop violet entirely (use `--color-ring` for the reply-target highlight too).

### 2.2 — Typography
- **Font:** Plus Jakarta Sans (headings + body) — friendly, modern, B2B SaaS. Load via `next/font/google`, set `--font-sans`, and **delete the Arial body override.**
- **Type scale (tokens):** 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36. Body = 16px, line-height 1.5.
- **Weights:** 700 headings, 600 emphasis/labels, 500 nav/buttons, 400 body. Use tabular figures for timestamps/counts.

### 2.3 — Shape, elevation, motion
- **Radius scale:** `sm 6px` (inputs/buttons), `md 10px` (cards), `lg 16px` (modals/bubbles). Pick one per role and stop mixing.
- **Elevation:** `e0` borders-only (nav, inputs), `e1` cards, `e2` popovers, `e3` modals. Define as shadow tokens.
- **Motion:** 150–250ms ease-out on hover/press; respect `prefers-reduced-motion`. Avoid >300ms. (Style says: subtle hover, no 3D, no complex shadows.)

---

## 3. What to change — prioritized backlog

### P0 — Foundation (do first, unblocks everything; ~half day)
1. **Rewrite [globals.css](../src/app/globals.css):** remove Geist vars, remove `Arial` body font, remove unused `--background/--foreground`. Add the full `@theme` token block from §2.1–2.3.
2. **Fix the font:** swap Inter → Plus Jakarta Sans in [layout.tsx](../src/app/layout.tsx), wire `--font-sans`, confirm body actually uses it.
3. **Adopt semantic classes** (`bg-primary`, `text-primary`, `bg-surface`, `border-border`, `ring-ring`, `bg-accent`). Find-and-replace the raw `zinc-900`/`blue-600`/`violet-400`/`emerald-600` usages onto tokens.
4. **Unify dark mode:** pick class-based (`dark` on `<html>`) so a toggle is possible, or commit to media-query and document it. Don't run both implicitly.

### P1 — Accessibility (CRITICAL, ~half day)
5. **Global focus-visible style:** add `focus-visible:ring-2 ring-ring ring-offset-2` to buttons, links, inputs (or a shared `<Button>`/`<Input>`).
6. **Replace emoji status glyphs** in [MessageBubble](../src/components/inbox/MessageBubble.tsx) with Lucide SVG icons (`Check`, `CheckCheck`, `Clock`, `AlertCircle`) + `aria-label` ("Sent", "Delivered", "Read", "Failed"). Color *and* icon differ — fixes color-only meaning.
7. **Touch targets:** bump reply button to ≥44px hit area (padding or `before:` hit-slop). Audit all icon-only buttons.
8. **Verify contrast** of muted text (`text-zinc-400/500`) against surfaces — several pairs are likely <4.5:1.

### P2 — Component polish (~1–2 days)
9. **Extract primitives:** `<Button variant=primary|secondary|ghost|destructive>`, `<Input>`, `<Card>`, `<Badge>`. Today every button re-declares the same long className. This is the single biggest consistency win.
10. **Standardize radius/elevation** per the scale (§2.3).
11. **Skeletons over text:** use [LoadingSkeleton](../src/components/LoadingSkeleton.tsx) for inbox/chat/account loading instead of `"Loading…"`.
12. **Richer empty states:** icon + headline + subtext + CTA (accounts empty, no chat selected, no personas).

### P3 — Surface upgrades (~1–2 days)
13. **Home/marketing page:** real hero (headline, subhead, primary+secondary CTA, product screenshot/illustration), a 3-up feature row, social proof. Currently near-empty.
14. **Auth pages:** already decent ([AuthCard](../src/components/auth/AuthCard.tsx)); apply tokens, add proper Google logo SVG to the "Continue with Google" button, add inline field validation on blur.
15. **Inbox refinement:** message-bubble spacing/typography, sticky date separators, unread badge styling, persona picker polish.
16. **Admin/settings:** consistent page headers, section cards, form grouping.

---

## 4. Effort & sequencing
- **P0 + P1 ≈ 1 day** and delivers ~70% of the perceived-quality jump (correct font, cohesive color, focus states, real icons). Do this first.
- **P2 ≈ 1–2 days** locks in consistency so it stays good.
- **P3 ≈ 2–3 days** is per-surface visual lift.

**Total: ~4–6 focused days** for a generic boilerplate-looking app → professional, accessible, on-brand product. No feature/logic changes required — this is theming, tokens, and polish.

---

## 5. Pre-delivery checklist (gate each PR)
- [ ] Body renders in Plus Jakarta Sans (not Arial)
- [ ] No raw color literals in components — semantic tokens only
- [ ] Every interactive element has a visible `focus-visible` ring
- [ ] No emoji/text-glyph icons — SVG (Lucide) with `aria-label`
- [ ] Color is never the only signal (icon/text accompanies)
- [ ] Touch targets ≥44px
- [ ] Muted text ≥4.5:1 contrast in light *and* dark
- [ ] Loading = skeleton; empty = guided state
- [ ] Verified at 375 / 768 / 1024 / 1440px and with reduced-motion on
