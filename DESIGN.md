# Yoyo — design book (v16, "cream and chrome")

The reference is `docs/design/concept-v16.html`; the owner's decisions behind it are in `docs/design/concept-history.md`
(v2–v17, moved there from the old local checkpoint). The old sticker book is kept at `docs/design/DESIGN-sticker-retired.md`.

## Palette

| Token                 | Light                                                                      | Dark                  | Use                                                                                                 |
| --------------------- | -------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------- |
| `--canvas` (paper)    | `#f4f1e6`                                                                  | `#0a0b0e`             | page                                                                                                |
| `--ink`               | `#0a0b0e`                                                                  | `#f4f1e6`             | text, 1px lines, solid buttons                                                                      |
| `--night`             | `#0a0b0e`                                                                  | `#15171c`             | the night itself: What is Yoyo's scenes, the page flood, the dim behind a sheet                     |
| `--moment-bg` / `-fg` | `#e9e4d4` / `#0a0b0e`                                                      | `#15171c` / `#f4f1e6` | night blocks (`moment`): a cream step off the page in the light theme, the lifted night in the dark |
| `--accent` (the blue) | `#2f5ff0` deep                                                             | `#9ed2ff` ice         | the third colour (owner, 2026-11-28): what is chosen, current, new or waiting for you               |
| `--accent-soft`       | `#dfe7ff`                                                                  | ice at 14%            | a pale-blue ground: a chosen filter, the days of a booking, an avatar, an empty state's mark        |
| `--glow`              | `#9ed2ff`                                                                  | same                  | the light itself: a dot, a unit (`%`, `h`), a pool in the night — never a surface                   |
| chrome                | `0xbfc4cc`, metalness 1, roughness 0.2, clearcoat 0.8, envMapIntensity 2.6 | same                  | the yo-yo and its string                                                                            |

**The dark theme is dark all through** (owner, 2026-11-29): no cream block in it — a night block (`moment`) is the
lifted night with cream type and the ice blue, a card that turns over under the pointer turns a step lighter
(`--turn-bg`), never cream. Only What is Yoyo keeps its light palette (owner, 2026-11-14).

**The light theme is light all through** (owner, 2026-12-09): a night block in the light theme is a lifted
cream/paper block with night type; the blue keeps its deep-on-cream form. A `moment` draws on `--moment-bg` and
`--moment-fg`, so the same block is a cream step off the page (`#e9e4d4`) in the light theme and the lifted night in
the dark, with no colour set by the component. What is Yoyo keeps its own story nights (its light-palette exception
above).

No yellow, no pastel stickers. **Flat** (owner, 2026-11-29: "no gradients in the design"): no gradient fills and no
coloured glows or coloured shadows anywhere — a night block is flat, a sheet is flat film, the blue is a flat
colour, a filled track is drawn with an element. `src/styles/flat.test.ts` guards it (What is Yoyo's 3D stage
aside). Ember red (`--sticker-ember`) only means "something is wrong".
The old `--sticker-*` names stay as quiet tones so unported pages keep working.

**The blue** is a role, never a page or a card: the chosen tab, chip, segment, date range and filter; counts and
unread marks; "Your turn" and a deal under way; the current step of a deal; stars and the favourite heart;
people's avatars (the account in the header is the bar's blue); focus rings; an underlined link under the pointer;
a chosen filter pill. A night block (`moment`) takes the blue of its ground: deep on its cream in the light theme,
ice on its night in the dark.
The main button stays ink.

## One place for each thing (owner, 2026-11-29)

"I don't want repeated things: the catalog is on the home, in the navigation and on its own page." Every block and
every control lives once at each screen width:

| Thing                             | Its place                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Categories                        | `/c` (the header's Catalog and the tab bar's Catalog are plain links to it)                                               |
| Search                            | the header's search button, which stretches out into the field inside the bar; on the home also the first slide's big box |
| Recently viewed                   | the home's second slide (the item page only remembers)                                                                    |
| Deals, wallet, settings, sign out | the account menu: the avatar on a computer, the tab bar's You sheet on a phone                                            |
| Messages, notifications           | the header (messages: the tab bar on a phone)                                                                             |
| Language                          | the header; a signed-in phone has it in the You sheet                                                                     |
| Theme                             | the header on a computer, the footer on a phone                                                                           |
| What is Yoyo                      | the header on a computer, the footer on a phone                                                                           |
| A chosen filter                   | its own pill in the results' bar                                                                                          |
| How many                          | the chip beside the title (a zero is not shown)                                                                           |
| Questions                         | `/faq`, linked from the footer                                                                                            |

**Centred** (same day: "centre the whole design"): page heads, the home's slides, the results' bar, card rows, tab
tracks, empty states, the footer and pagination are composed on the page's centre axis. Lists, forms and reading
text inside keep reading from the left.

**Filled, never narrow** (same day: "the cards are so small — I want them to fill most of the space"): a block
spans the width of its column. A form lays its fields side by side where there is room (container queries:
the settings' fields two or three to a row, confirming one's identity with the what and why on the left and the
two photos on the right); a page to read keeps a comfortable line but sits as one block on the centre axis
(contents + text). Only a lone sign-in form stays a narrow column.

## The system (owner, 2026-11-26: "one style, one beautiful grid, the logic worked out")

Every working page is built from the same five things. Utilities live in `apps/web/src/app/globals.css`,
tokens in `apps/web/src/styles/tokens.css`, the components in `components/ui`.

### Grid

- **One container**, `page`: 1440px at most, a 16px gutter (32px from 640px). The floating header capsule,
  the footer and the phone's tab bar all sit on the same two edges, so the title of every page starts on the
  same line as the logo above it. `page-narrow` (48rem) is left for a lone form only.
- **Three layouts**, nothing in between:
  - one column;
  - `layout-split`: the work on the left, a **24rem** column of tools on the right (a deal, a booking,
    notifications and saved searches). The item page keeps its own 7:5 split: the calendar needs two months;
  - `layout-rail`: an **18rem** rail on the left, the content on the right (search filters, the settings'
    sections, a document's contents, the FAQ's contact card).
    Below lg both are one column, in reading order; a sticky column sticks at `top-24`, under the header.
- **Card grids**: `grid-cards` (2 → 4 columns) for items across the page, `grid-cards-rail` (2 → 3) beside a
  rail, `grid-tiles` (1 → 2 → 3) for wider cards (people, shops, my items). Gutter 12px, 16px from 640px; 32px
  between rows.

### Rhythm

A 4px scale used in a few named intervals, tight inside, generous between:

| Utility           | Phone / from 640px           | Between                                          |
| ----------------- | ---------------------------- | ------------------------------------------------ |
| `page-y`          | 32 top, 56 bottom / 48, 80   | the header and the page, the page and the footer |
| `page-chapter`    | 80 / 112, top and bottom     | the chapters of a page that persuades (the home) |
| `stack-page`      | 40 / 56                      | the page header and each section                 |
| `stack-section`   | 16 / 20                      | a section's heading and its content              |
| `stack-sheets`    | 16 / 24                      | sheets in a column                               |
| `<Sheet>` padding | 20 / 24 (`pad="sm"` 16 / 20) | a sheet's edge and its content                   |

### Type

Four display steps about 1.4× apart (Sofia Sans Extra Condensed 900, uppercase), named by the place of the
heading, never by a size:

| Role           | Size      | Used for                                                                      |
| -------------- | --------- | ----------------------------------------------------------------------------- |
| `type-hero`    | 48 → 96px | a scene, a reading page's banner                                              |
| `type-title`   | 40 → 64px | the page's h1 (in `PageHeader`; it shrinks only so far its longest word fits) |
| `type-section` | 32 → 46px | a section of a page; a builder step                                           |
| `type-block`   | 26 → 34px | the heading of a sheet, or of a group inside a column                         |

Small caps: `type-label` (14px bold, 0.03em) names a field or a group; `type-caption` (12px, 0.04em) tags a
fact or sits on a chip. Text is **Onest** 400–700 on Tailwind's steps (12 · 14 · 16 · 18 · 20 · 24).
No kicker above a heading: where it is, or how many, goes beside it as a chip ("Price 4 / 6", "My deals 3").
Slogans are general, never a list of concrete things.

### Surfaces

- **One sheet** (`components/ui/Sheet`): a flat film a little lighter than the page (`--sheet-bg`), a lit top edge
  and a soft neutral fall of shadow (`--sheet-shadow`), both theme tokens. Its edge says its role: `quiet` (1px at
  15%) for almost everything, `ring` (2px ink) for the one block that waits for you (your turn, the booking
  you are making, the item's price and calendar), `danger` for a dispute. Nothing is nested in a sheet; a list
  inside one is rows between hairlines.
- **Four corners**: `rounded-tile` 10px (a thumbnail, an icon's square), `rounded-media` 14px (cards, sheets,
  photos, panels, multi-line fields), `rounded-float` 28px (what floats: the tab bar, a bottom bar, a phone
  sheet, a chat bubble), `rounded-pill` (buttons, fields, chips, the header capsule).
- An empty list is a quiet sheet (`EmptyState`) across the whole width of its column, with little air inside
  (owner, 2026-11-29: "too small in width", "too much empty space"): where there is room (a container query, from
  42rem) the small still mark, the title at the block step and one line on the left, the next step on the right;
  in a narrow column or on a phone the same things stack on the centre axis.

### Controls

- **Buttons** are pills in two sizes: `lg` (48px) only for the one decisive action at the end of a form
  (sign in, save, pay, send the request) and a scene's call to action; `md` (40px) everywhere else: a page
  header's actions, a sheet, a row, an empty state. One filled (the main action), the rest outlined.
- **Badges** (a status, "Your turn") are 28px pills, 14px bold, an icon at 14px; a count beside a heading is a
  plain outlined pill sized to its heading.
- **Switches between views**: a segmented pill for two or three views of the same thing (I rent / I lend, the
  theme, the settings on a phone), the chosen one filled with the blue; the profile's sections are a pill track
  (a quiet capsule) with a blue pill that slides to the chosen tab, each tab with its count.
- **Icons** are drawn line icons, one family: round caps, about 1.3px of line on screen whatever the
  viewBox (24-unit icons at 16–18px take 1.75–2); a "+" on a filled button is bolder.
- **Dialogs** float: `rounded-float`, a 24px (32px) inside, the title at the block step.

### Page

`PageHeader` is the head of every working page, on the centre axis: crumbs above; the thing's picture when it
has one (a deal, a booking); the title with its count as a chip (never a zero); badges and facts under it; one
line on what the page is; the page's actions under the title (`md` buttons, the main one filled); and what works
on the whole page under it, full width (chips, a notice). `align="start"` keeps the older left head for a page
that asks for it. `Section` is a section of a page: its heading at
the section step, an action on the same line ("See all"), its content below. Scenes (the home, What is
Yoyo), sign-in and status pages (404) keep their own composition, on the same container and scale.

## The mark

`components/brand/Mark`: a solid yo-yo with the slit across its face, on a short string. The yo-yo appears in
two places only: as the **logo** (the header, the favicon, the app icon) and as the hero of **What is Yoyo**,
the story page with its 3D scenes. It is never used as decoration anywhere else on the site — no yo-yo
windows, strings, beads, spinners or icons on the home or the working pages (owner, 2026-11-28). Loaders are
plain spinners; icons are drawn line icons.

## Header

A floating capsule on the page's grid, in two groups with nothing floating between them (owner, 2026-11-29: "the
navigation looks crooked"): on the left the mark and the wordmark, Catalog (a link to `/c`) and What is Yoyo with a
blue dot under the current one; on the right the **search button**, the preferences in **one group** (theme,
country, language: one outline around them on a computer; the country and the language are the same kind of
control — a pill with its icon, code and chevron that opens a small menu of names with their codes and the current
one checked, `useMenuButton`), then "Lend an item", messages, notifications and the
account (or Sign in, Sign up). It hides as you scroll down and comes back as you scroll up. On a phone the capsule
keeps the mark, the search, the country, the language (visitors, with its globe from 360px so `RU` never reads as a
country beside `LV`) and the bell; the tab bar below (Home, Catalog, Lend, Messages, You) never moves, and its You
opens the account sheet (profile, deals, wallet, settings, the languages, sign out).

**The search** is one button, in the same place on every page, the home too (owner, 2026-11-29: "the search is
there, then it isn't — make it a button"): a pill with the magnifier, "Search" and a `/` keycap on a computer, the
magnifier alone on a phone. Pressed, it **stretches out into the field inside the bar itself** (same day: "not
opening below — stretching in the navigation"): the links and the preferences step aside, and the field grows from
the button's side (the right) across the bar in 380 ms (`animate-search-open`; at once with reduced motion), with
one round × after it that folds it back. The suggestions of categories, items and people (an `@name` looks only for
people) fall under the field. The slash key and Ctrl/⌘ K open it too; Escape and the × fold it back with the focus
on the button; a search, a click elsewhere or a page change fold it too. On the results page it opens with the
words that were searched, selected, so typing replaces them. The home also has its own big box on the first slide.
Confirming the email is asked on one's own profile.

## Cursor

`components/motion/DropCursor`: a drop of ink (mix-blend difference) that swells with speed and pulls a tail,
is drawn to anything clickable and spills over it, splashes on a click. Mouse only; never with reduced motion.
Mark the text to fill with `data-cursor-text`.

## The home

Four slides, each at least a full screen (`HomeSlide`: `100svh`, content centred both ways; no snapping — the
owner turned it down on 2026-11-13), owner 2026-11-29. The same day: "too much empty space" — so each slide is
**filled**, its content sized from the screen's height as well as its width (the promise up to `min(13rem, 22vh)`,
the month's figure up to `min(17vw, 25vh)`, gaps in `vh`), never a small group floating in a big frame:

1. **Search** — "Rent it nearby. / It comes back." as large as the page allows (its longest word always fits), the
   big search box with suggestions under it, and the four guarantees right under it, one group on the centre of
   the slide (each its line icon in an ink disc, the title, one line: they say what Yoyo is).
2. **Recently viewed** — four things this browser opened, with square photos, and Clear; before it opened
   anything, what was just added, with All new items. Never an empty slide.
3. **Your things can earn** — the calculator on the flat moment slide (cream in the light theme, night in the
   dark): the month as the one big figure, the year under it, two flat sliders (price a day, days a month) with
   their ends under them. No button: the next slide carries it.
4. **Start** — Rent (to the catalog) and Lend (to the builder) as two doors across the page, one above the other,
   their words at one size as large as the door allows; each turns over under the pointer.

The categories are the catalog page's; the questions are the FAQ page's. The yo-yo's own scenes (three.js, GSAP,
Lenis) live on What is Yoyo (`/what-is-yoyo`), and only there.

## Results

Search and category pages: the centred head (crumbs, the title with how many it found, the category's lead, the
subcategory chips in one row), then **one bar** for everything that works on the results (`FilterBar`): Price,
Dates and City as pills that open their panel (under the pill from 640px, a bottom sheet on a phone; Escape or a
click outside closes it and the focus returns), a hairline, the sort as a pill with its orders, then "Tell me about
new items" and Reset all. A chosen filter shows its value on its own pill, in the blue, with a cross. On a phone
the pills scroll sideways in one row. Cards run four across from lg (`CardRow`), a short last line centred; the
pagination under them; an empty result is the quiet sheet with what to loosen in one sentence and what is new.

## Profile

Two columns on a computer (owner, 2026-11-29: "too much empty space" in the profile too): the person's **card** on
the left (24rem, staying in view while the items scroll) and what they have on the right; one column on a phone,
the card first. The card is one quiet sheet on its centre axis: the blue mark with the initials, the name, where and
since when, what is confirmed (identity in the blue), the person's few words, the figures (deals, rating,
followers, following, reviews; only what is above zero, two to a line) between hairlines, and the actions (Follow
and Write; your own: Edit profile), Share in the card's corner, Report under the card. The right column: a new
account's first steps (one sheet across the column: a bar of five, the steps as rows), then the centred pill track
with the sliding blue pill (counts only above zero; your Following appears once you follow someone) and its panel:
cards three to a line.

## Motion

Text: words rise out of a mask (`expo.out`). Flights: `power3.inOut`. Scroll-driven values are smoothed, never
re-triggered. Everything fits 320–2560 px, centred.

## The admin panel

It follows the site's theme and language, with its own switches (owner, 2026-11-26); night is where it
shines. One blue, ice (`--admin-light`, a deeper blue on cream), flat (2026-11-29: no gradients, so no pools of
light behind the page): a dot for what waits, today's bar, the end of a sparkline. Glass stays faint
(`.admin-glass`): a thin flat sheet of paper over the night, a lit top edge, a soft shadow; the same sheet as the
site's, with the same type roles and corners. Information first:

- Every figure counts up as it arrives (`useCountUp`, `CountUp`); summary rows are `StatCard`s.
- A figure gets a small drawing when it has a story: two weeks as a sparkline with the last week against the
  one before, a share as a filled line, the money held as one bar of three parts.
- Charts are pills grown from the floor one day after another; pointing at (or focusing) a day reads it out.
- Blocks come out of a blur in turn (`.admin-rise`, `--i`), a change of section replays it, table rows arrive
  one after another. All of it is still with reduced motion, in tests and in automated browsers.
