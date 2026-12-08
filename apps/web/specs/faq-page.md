# FAQ page (/faq) — sample test plan

**Seed:** `apps/web/e2e/home.spec.ts`
**Status:** sample in the planner's format, derived from `src/app/[locale]/faq/page.tsx`. Not yet generated into `e2e/`.

## 1. FAQ page

### 1.1 Page loads with its banner and the question list

1. Open `/faq` as a visitor.
2. Expect the page title heading (level 1) from `messages/en.json` `faq.title`.
3. Expect at least one question group and one question to be visible.

### 1.2 A question opens and closes

1. Open `/faq`, click the first question.
2. Expect its answer to become visible; click again, expect it hidden.

### 1.3 Contact link

1. Open `/faq`.
2. Expect a `mailto:` link in the side panel pointing at the public contact address.

### 1.4 Language routes

1. Open `/lv/faq` and `/ru/faq`.
2. Expect `html[lang]` to match and the translated title to show.
