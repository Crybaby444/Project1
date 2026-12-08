# Yoyo — "everything in its place": centred, flat, no repeats (2026-11-29)

## Why

The owner, 2026-11-29 (after PR #168): the home "already looks better", but

- centre the whole design and make it more thought through;
- no gradients anywhere;
- the profile "looks unthought";
- nothing repeated: today the catalog is on the home, in the navigation (a mega-menu) and on its own page;
- the home holds four things, each a full-screen slide: recently viewed, a beautiful calculator, the search,
  a call to action (rent / lend);
- after a search the results, the filters and the rest must each have their own place, "not everything
  everywhere".

The owner chose full autonomy (no confirmation questions), so the calls below are mine; they are listed at
the end so they can be checked.

## Goals

1. **One place for each thing.** Each function lives once per screen width:

   | Thing                             | Its place                                                                      | Removed from                                      |
   | --------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------- |
   | Categories                        | `/c`                                                                           | home index, header mega-menu, phone catalog sheet |
   | Search                            | header; on the home the hero box (the header box appears once it scrolls away) | phone catalog sheet                               |
   | Recently viewed                   | home                                                                           | `/c`, item page                                   |
   | New items                         | home (when nothing was viewed yet), sort "new" in search                       | `/c` "New in the catalog"                         |
   | Deals, wallet, settings, sign out | the account menu (avatar on a computer, the You tab's sheet on a phone)        | profile shortcuts row                             |
   | Messages, notifications           | header (and the phone tab bar for messages)                                    | profile shortcuts row                             |
   | Language                          | header; for a signed-in phone user the You sheet                               | footer                                            |
   | Theme                             | header toggle on a computer, footer on a phone                                 | footer on a computer                              |
   | What is Yoyo                      | header on a computer, footer on a phone                                        | phone catalog sheet                               |
   | Active filters                    | the filter pill itself shows its value                                         | the chips row under the toolbar                   |
   | Result count                      | the chip beside the title                                                      | the "N items" line (kept for screen readers)      |
   | FAQ                               | `/faq`, linked from the footer                                                 | the home's FAQ block                              |

2. **Centred.** Page heads (crumbs, title with its count, actions), the home's slides, the filter bar, card
   rows, tab tracks, empty states, pagination and the footer are composed on the page's centre axis.
   Lists and forms inside keep reading from the left.
3. **Flat.** No gradients and no coloured glows: night blocks are flat night, sheets are flat film, the blue
   is a flat colour. Hard-edged fills (a slider's progress) are drawn with elements, not gradient syntax.
4. **The home is four full-screen slides** (`min-height: 100svh`, content centred both ways, no scroll
   snapping — the owner rejected snapping on 2026-11-13):
   1. _Search_ — the promise in display type, the big search box with suggestions, the four guarantees at
      the foot of the slide (they say what Yoyo is: SEO decision of 2026-11-06).
   2. _Recently viewed_ — the items this browser opened (up to four), with "Clear". Before anything was
      viewed the slide shows what is new, with "All new items".
   3. _Your things can earn_ — the calculator on a flat night slide: the month's rent as the hero figure,
      the year under it, two large sliders (price a day, days a month).
   4. _Start_ — two large choices side by side: Rent (to the catalog) and Lend (to the listing builder).
5. **Results** (search and category pages): centred head, the subcategory chips under it, one centred
   filter bar (Price, Dates, City as pills that open a panel — a bottom sheet on a phone; Sort and "Tell me
   about new items" at its end; "Clear all" when something is chosen), then the cards across the full
   width (4 columns), centred when there are fewer, and the pagination.
6. **Profile**: a centred head on the page itself (no night band): the avatar, the name, where and since
   when, what is confirmed, the about line, one row of figures between hairlines (deals, rating, followers,
   following, reviews — only what has happened), the actions. Then the first steps (own profile, first
   month) as one sheet with a progress bar and rows; then the centred tab track and its panel.

## Non-goals

- What is Yoyo (owner: do not touch), the item page layout, the deal and wallet flows, the admin layout
  (only its gradients go).
- New data or API: everything uses what the site already loads.

## Anti-goals

- A home that is a long scroll of blocks again; a block repeated on two pages; a control visible twice on
  one screen.
- Explanatory lines under titles (owner, 2026-11-28).
- Decoration: yo-yos, glows, gradients, stickers.

## Approaches considered

1. **Re-arrange inside the current pages** (chosen): keep the system (PageHeader, Sheet, type roles, grid),
   centre it, remove the duplicates, rebuild the home as slides and the results' filters as a bar.
   Cheapest, keeps every test anchor that still makes sense, and the owner liked the current calm style.
2. **A new visual direction** (new palette, new type): rejected — the owner said the home "already looks
   better"; the request is about order, centring and repeats, not a new look.
3. **Keep the mega-menu, drop the `/c` page**: rejected — the categories need a page for SEO and for
   phones; a menu cannot be shared or indexed.

## Calls made without the owner (check these)

- The four guarantees stay on the search slide (the home must say what Yoyo is).
- Before anything is viewed, the second slide shows new items rather than staying empty.
- The calculator has no button of its own: the Start slide right after it carries Lend.
- On a phone the header loses the avatar; the You tab opens the account sheet (profile, deals, wallet,
  settings, language, sign out).
- The header keeps "What is Yoyo" and the theme toggle on a computer; on a phone both are in the footer.
- The recently viewed strip leaves the item page (one place: the home).
- Results are not sticky: the bar sits under the head.
- Own profile: the Following tab shows only when you follow someone.
