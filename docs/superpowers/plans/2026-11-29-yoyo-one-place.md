# Everything in its place — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A centred, flat Yoyo where each thing has one place: the home as four full-screen slides, results with one filter bar, a thought-through profile.

**Architecture:** Keep the design system (PageHeader, Sheet, type roles, `page` grid) and re-compose it on the centre axis. Duplicated blocks and controls are removed, not hidden. The home becomes four `HomeSlide`s; the results' rail and chips row become one `FilterBar` of pills.

**Tech Stack:** Next.js 16 (app router, next-intl), React 19, Tailwind 4, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-29-yoyo-one-place-design.md`

## Global Constraints

- No `gradient(` and no coloured blur glow (`shadow-[0_0_<blur>…accent|glow]`) in `apps/web/src`, except What is Yoyo's 3D stage (`components/home/**`, owner: do not touch).
- Copy in EN, LV, RU; RU «вы», LV «jūs»; no explanatory line under a title; verbs on buttons.
- Phones 320 and 390 px, desktop 1440 px, both themes; no horizontal scroll; the phone tab bar never covers a slide's content.
- `prefers-reduced-motion`: everything still and readable.
- One place per width for every control (spec table).

## Review Focus

- A visitor with an empty browser (no recently viewed): slide 2 shows new items, never an empty slide.
- Recently viewed holds 1–3 items: the row is centred, not stuck to the left.
- The home's header search: hidden while the hero box is on screen, shown after scrolling past it, and always shown on every other page (including after client navigation away from the home).
- A filter pill with a value: shows the value, clears with its ×, and the phone panel is a sheet that fits 320 px.
- A new person's own profile with nothing yet: no row of zeros, no empty Following tab.

---

### Task 1: Flat surfaces

**Files:**
- Modify: `apps/web/src/styles/tokens.css` (`--sheet-bg` flat), `apps/web/src/app/globals.css` (admin pools and glass flat), `apps/web/src/components/ui/Sheet.tsx` (no night glow), `apps/web/src/components/wallet/WalletView.tsx`, `apps/web/src/components/layout/SiteFooter.tsx` (underline without gradient), and every file with a coloured blur glow.
- Test: `apps/web/src/styles/flat.test.ts` (new)

- [ ] **Step 1:** Write `flat.test.ts`: walks `src/**/*.{ts,tsx,css}` (skipping `*.test.*` and `components/home/`), asserts no line matches `/gradient\(/` and none matches `/shadow-\[0_0_\d+px[^\]]*(accent|glow|77_124|158_210)/`.
- [ ] **Step 2:** Run `pnpm vitest run src/styles/flat.test.ts` — FAIL listing the files.
- [ ] **Step 3:** Flatten each hit (flat colours; spread-only rings stay).
- [ ] **Step 4:** Run the test — PASS. Commit `style(web): flat surfaces — no gradients, no glows`.

### Task 2: Centred page head

**Files:**
- Modify: `apps/web/src/components/ui/PageHeader.tsx`
- Test: `apps/web/src/components/ui/PageHeader.test.tsx` (new)

**Interfaces:** Produces `PageHeader` with an `align?: 'center' | 'start'` prop, default `'center'`; `data-align` on the `<header>`.

- [ ] **Step 1:** Test: default render has `data-align="center"`; the crumbs, title row and actions sit in one centred column (`items-center text-center`); `align="start"` keeps today's layout.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): page heads on the centre axis`.

### Task 3: Header and phone bar — one place each

**Files:**
- Modify: `apps/web/src/components/layout/SiteHeader.tsx`, `SearchCell.tsx`, `MobileTabBar.tsx`, `UserMenu.tsx`
- Delete: `apps/web/src/components/layout/CatalogMenu.tsx`
- Create: `apps/web/src/components/layout/AccountSheet.tsx`, `apps/web/src/lib/home/hero-search.ts`
- Test: `SiteHeader.test.tsx`, `MobileTabBar.test.tsx` (new)

**Interfaces:**
- `HERO_SEARCH_ATTR = 'data-hero-search'`; `useHeroSearchInView(active: boolean): boolean` in `lib/home/hero-search.ts` (true while an element with the attribute intersects the viewport; true on the server and first render when `active`).
- `AccountSheet({ open, onClose })` — profile, deals (waiting count), wallet, settings, the three languages, sign out.

- [ ] **Step 1:** Tests: the header's Catalog is a link to `/c` (no `aria-expanded` button); on `/` the search cell carries `inert` + `data-hidden` until the hero leaves; the avatar wrapper is `max-lg:hidden`; the tab bar's Catalog links to `/c`; signed in, "You" is a button that opens a dialog with links to `/u/{id}`, `/bookings`, `/wallet`, `/settings` and a sign-out button.
- [ ] **Step 2–4:** Implement, run `pnpm vitest run src/components/layout`, commit `feat(web): the catalog is one page; the header search steps aside on the home; the account on a phone is the You tab`.

### Task 4: Footer without repeats

**Files:** Modify `apps/web/src/components/layout/SiteFooter.tsx`; Test `SiteFooter.test.tsx`.

- [ ] **Step 1:** Test: no language links in the footer; "What is Yoyo" and the theme control have `lg:hidden`; FAQ, terms, privacy, cookies, contact and cookie settings remain; the block is centred.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): a centred footer with nothing the header already has`.

### Task 5: The home — four slides

**Files:**
- Rewrite: `apps/web/src/app/[locale]/page.tsx`
- Create: `apps/web/src/components/home-slides/HomeSlide.tsx`, `HeroSearch.tsx`, `RecentSlide.tsx`, `StartSlide.tsx`, `CardRow.tsx`
- Rewrite: `apps/web/src/components/market/LendCalculator.tsx`
- Modify: `apps/web/src/components/catalog/SearchBox.tsx` (`size?: 'compact' | 'regular' | 'hero'`, replaces `compact`), `apps/web/src/components/market/TrustRow.tsx` (centred)
- Delete: `apps/web/src/components/market/ForYou.tsx`, `HomeFaq.tsx` (unused after)
- Messages: `apps/web/messages/{en,lv,ru}.json` → `market.recent`, `market.start`, `market.lend` (no `cta`)
- Test: `RecentSlide.test.tsx`, `LendCalculator.test.tsx`, `apps/web/e2e/home.spec.ts`

**Interfaces:**
- `HomeSlide({ id, labelledBy, tone?: 'paper' | 'night', first?: boolean, children })` — `min-h-svh` (`first`: minus the header's room), centred both ways, phone padding above the tab bar.
- `CardRow({ items, eager? })` — centred flex row: 2 per line on a phone, 4 from lg.
- `RecentSlide({ fresh: CatalogItem[] })` — recently viewed (max 4) or `fresh` (max 4).

- [ ] **Step 1:** Tests: `RecentSlide` shows "New on Yoyo" + 4 fresh items + link `/search?sort=new` when nothing is remembered; with 2 remembered items it shows them under "You looked at" with a Clear button; the calculator shows 90 € a month and 1 080 € a year at 15 € × 6 days and no link to `/listings/new`; e2e: four `[data-home-slide]`, each at least the viewport tall at 1440×900 and 390×844, the hero search submits to `/search?q=`, no category index on the home.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): the home in four full-screen slides`.

### Task 6: The catalog page and the item page

**Files:** Modify `apps/web/src/app/[locale]/c/page.tsx`, `apps/web/src/app/[locale]/listings/[id]/page.tsx`; Test `apps/web/e2e/catalog.spec.ts`.

- [ ] **Step 1:** e2e: `/c` has the title with the total as its chip, the index, and neither "New in the catalog" nor "Recently viewed"; the item page has no recently viewed strip.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): the catalog page is the categories`.

### Task 7: Results — one filter bar

**Files:**
- Rewrite: `apps/web/src/components/catalog/Filters.tsx` → exports `FilterBar`; Modify `CatalogResults.tsx`, `CatalogShell.tsx` (status `sr-only`), `Toolbar.tsx` (folded into the bar, deleted), `RentalRules.tsx` (centred)
- Delete: `ActiveFilters.tsx` + test
- Test: `Filters.test.tsx` (rewritten), `apps/web/e2e/catalog.spec.ts`, `catalog-a11y.spec.ts`

**Interfaces:** `FilterBar({ params, cities, country, today, total, save })`; `FilterPill({ label, value?: string, onClear?, children })` — a button with `aria-expanded` that opens its panel (an anchored panel from sm, a bottom sheet below), Escape and outside click close it.

- [ ] **Step 1:** Tests: pills Price / Dates / City; with `priceMax=20` the Price pill reads "up to 20 €", is `aria-pressed`, and its × navigates without `priceMax`; "Clear all" shows with ≥1 filter and resets to the path (keeping `q`); sort select and the alert button are in the bar; results grid has 4 columns from lg; the title's chip shows the total.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): results with one filter bar and nothing repeated`.

### Task 8: Profile

**Files:** Rewrite `apps/web/src/components/profile/ProfileHero.tsx`; Modify `ProfileAbout.tsx`, `components/people/ProfileSocial.tsx` (no shortcuts; rating as a figure), `ProfileTabs.tsx` (centred, Following only when > 0), `components/onboarding/FirstSteps.tsx` (progress bar + rows), `app/[locale]/u/[id]/page.tsx`; Test `ProfileTabs.test.tsx`, `ProfileSocial.test.tsx` (new).

- [ ] **Step 1:** Tests: no links to `/wallet`, `/messages`, `/notifications`, `/bookings` on the profile; the figures row omits zeros and shows the rating when there is one; own profile with no follows has no Following tab.
- [ ] **Step 2–4:** Implement, run, commit `feat(web): a centred, calm profile`.

### Task 9: Docs, checks, release

- [ ] Update `DESIGN.md` (Surfaces flat, Page centred, Header, The home, Results, Profile), `docs/CHECKPOINT.md`, `docs/OWNER-TODO.md` (new LV strings to proofread).
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` in `apps/web`; targeted e2e (`home`, `catalog`, `catalog-a11y`, `fit-on-phones`, `theme`, `language-menu`, `site-quality`) against a production build.
- [ ] Screenshots 320 / 390 / 1440 × light / dark of home, `/c`, a category, search, own and other profile; fix what they show.
- [ ] PR, green CI, merge; update memory `yoyo-ui-system`.
