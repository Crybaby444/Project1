# Yoyo design book — "Heavy metal, one light"

The single source for how Yoyo looks, moves and speaks. Use it for every UI task: the marketing intro (`docs/design/concept-v11.html`), the product screens in `apps/web`, emails, and anything else that carries the brand. Retired: the Slush "Sticker" reference (`docs/design/DESIGN-slush-retired.md`) and the particle "city of light" of concepts v7–v9.

Status: direction as of 2026-11-13 (concept v11; v10's hanging plates, phone and toy physics were rejected as cardboard). The owner approved the dark hero and asked for the page to follow the weblove reference in concept and motion, never in colour: one heavy chrome object, chains that thread the page, short uppercase lines, plates that hang on chains. Values below are the ones shipped in the concept; change them here first, then in code.

## 1. Direction

- **Product.** Yoyo lets people in Riga rent things from neighbours for a day or a week. A deposit is held and always comes back.
- **Character.** Heavy, exact, playful under the surface.
- **World.** A workshop at night: dark chrome, steel chain, one ice-blue light. Everything on the page is either metal, ink, or light.
- **Moments.** One continuous scene behind the whole page: a big chrome yo-yo in studio light that turns slowly and leans toward the pointer, a chain from above into it, two chains crossing the frame with real perspective. The scroll moves the object through the page (aside for the steps, small behind the catalog where the second chain lights up, out before the facts, back to the centre for the last word). Everything else is typography.
- **Signature.** The chain. It hangs the yo-yo, crosses the page, and over the catalog turns into light. It always comes back.

What this is not: pastel sticker tiles, cartoon faces, die-cut outlines, particles, glowing grids, yellow or any second hue, eyebrow labels above headings, cards as page structure. All tried and rejected.

## 2. Colour

One tinted neutral ramp plus one accent. Everything is built from these.

| Token | Value | Use |
| --- | --- | --- |
| `--night` | `#0b0c10` | Page background, ink on light surfaces |
| `--night-2` | `#13151c` | Raised panels: cards, cells, nav |
| `--night-3` | `#1b1e27` | Hover step of a panel |
| `--cream` | `#f4f1e6` | Primary text, primary button, the string, the mark |
| `--muted` | `rgba(244,241,230,.4)` | Secondary and muted text, labels |
| `--line` | `rgba(244,241,230,.12)` | Hairlines and borders |
| `--glow` | `#9ed2ff` | The accent, an ice-blue light: key words, step numbers, the picked thing, the route, success states, "comes back" |
| `--blue` | `#4da2ff` | "You" on the map, the brand mark, the body of the yo-yo of light |

Rules
- Text roles are three: cream, `rgba(244,241,230,.72)` for body on dark, `--muted` for labels. Not more.
- Glow appears once or twice per screen as text, a line or a light. It never fills a surface bigger than a chip.
- There is no yellow, green, violet or orange anywhere. Success is glow, not green. Errors use `#ff6b57` only inside product forms.
- Blue is reserved for the user's own position, the mark and the yo-yo. Never for buttons.
- Light surfaces (the booking card) use cream with `--night` text; they float over the scene with one soft neutral shadow `0 24px 60px rgba(0,0,0,.5)`.
- No hue gradients, no coloured glows, no coloured borders. Depth comes from surface steps and hairlines. The only gradients are night → transparent veils that make text readable over a scene.
- Chrome is one material everywhere: `MeshPhysicalMaterial` color `#3b3f49`, metalness 1, roughness 0.22, clearcoat 0.6, env map intensity 1.3 (RoomEnvironment), lit by a white key `(6, 9, 10)`, an ice-blue rim `(-9, -2, -6)` at 3.2 and a faint cream fill. The glowing chain is the same material with emissive `#9ed2ff` up to 1.6.
- Plates (CSS): `linear-gradient(160deg, #1d2029, #0f1116 60%)`, hairline `rgba(244,241,230,.14)`, inner top highlight 1px, shadow `0 30px 50px -20px rgba(0,0,0,.8)`, a chrome rivet at the top where the chain strip meets them.

## 3. Type

Two families, loaded from Google Fonts until the project buys its own.

- **Sofia Sans Extra Condensed 900** — display only. Uppercase, `line-height: 0.8`, `letter-spacing: -0.005em`. The wordmark, section headlines, step titles, row names, big numbers.
- **Onest** — everything else. Latin Extended and Cyrillic covered, so LV and RU set in the same face.

| Role | Family | Size | Weight | Notes |
| --- | --- | --- | --- | --- |
| Wordmark | Sofia | `clamp(9rem, 32vw, 40rem)` | 900 | Hero only, cut off at the bottom edge like a sign |
| Section headline | Sofia | `clamp(4.5rem, 13vw, 13rem)` | 900 | Two short lines |
| Step title / row name | Sofia | `clamp(2.8rem, 6vw, 6.2rem)` | 900 | |
| Big number | Sofia | `clamp(5rem, 9vw, 9rem)` | 900 | `tabular-nums` |
| Statement | Onest | `clamp(2.1rem, 5.2vw, 5.6rem)` | 700 | `letter-spacing: -0.04em`, `line-height: 1.04` |
| Subhead | Onest | `clamp(1.8rem, 3.6vw, 3.6rem)` | 700 | `letter-spacing: -0.035em` |
| Lede | Onest | 17–23px | 500 | `line-height: 1.4`, max 24em |
| Body | Onest | 15–17px | 500 | `line-height: 1.45` |
| Label | Onest | 14px | 600 | Sentence case, `letter-spacing: 0.01em`, muted, a 22px rule before it |
| Button | Onest | 13–15px | 700 | Uppercase, `letter-spacing: 0.04em` (the one place caps live outside display) |
| Meta / caption | Onest | 12–13px | 500 | Never negative tracking |

Rules
- Sentence case everywhere except display headlines and buttons.
- Headlines, labels, buttons and captions have no trailing period. Paragraphs keep theirs.
- Numbers use `font-variant-numeric: tabular-nums` and one format: `€12/day`, `€40`, `400 m`, `4.9 of 5`.
- No italics for emphasis; use glow colour or weight 700.

## 4. Spacing, radius, layout

- 4px grid. Common steps: 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 96.
- Page gutter `clamp(16px, 4vw, 56px)`. Content max width 1180px for the nav, full bleed for scenes.
- Section rhythm: `12–14vh` top padding, `10–12vh` bottom. Scenes (hero, map, final) are `100vh`.
- Radius by size, nested radius = outer − padding, never below 4:
  - chips and small pills 14–16 (height 32: radius 16)
  - buttons 22 (height 44), big buttons 28 (height 56)
  - nav 32, booking card 24, panels and cells 24–32
  - no `9999px`; write the real half-height so it animates.
- Hairline borders `1px solid var(--line)`.
- Phone: everything stacks in reading order, scenes keep 100vh, copy sits on top of the scene with a stronger veil, widgets pin to the bottom edge.

## 5. Components

Each one exists in `docs/design/concept-v11.html`; copy the CSS from there.

- **Nav.** Fixed, no background, full width with the page gutter: mark + wordmark left, links with an ice-blue underline on hover and on the active section, then `Log in` (ghost) and `Sign up` (solid). On phones: mark, `Sign up`, `Menu`.
- **Mark.** Flat, one colour: a filled circle with a dark slot across the middle and a short string above. Lives in the nav, the scroll string and favicons. Never a face, never a gradient.
- **Buttons.** Pills with a 1px cream border. `solid` = cream on night, `ghost` = cream outline. Big variant for heroes. Magnetic on hover (±22% of the pointer offset), press scales 0.96.
- **Label.** 14px 600 muted with a 22px rule before it. Sentence case.
- **Statement.** Two display lines, each revealed from below on scroll; the last phrase in glow. Then the four steps as a hairline list (number in glow, display title, body on the right); the row in view is at full strength, the rest at 32%.
- **Plates.** Category cards that hang on chain strips (`.chain-strip`: a repeating SVG link pattern) with a chrome rivet; staggered vertical offsets; they swing with scroll velocity and lean toward the pointer. First-row plates sit above second-row chains.
- **Phone.** A dark plate with a 9:19 screen hanging on a chain; it swings with the scroll. The screen is a vector night map (SVG: streets, avenues, a river, a park, lit windows), nine pins with price tags, a route drawn with `stroke-dashoffset`, and the booking sheet, status feed, wallet and rating as DOM over it. Five scenes scrubbed by scroll, captions on the left.
- **Scene captions.** Step number in glow, display title, one-sentence body. One caption at a time, crossfade; the captions stack in one grid cell so nothing overlaps the progress line.
- **Screen widgets.** Price tags cream 11px 700; the picked one glow; `You` blue. Booking sheet cream, radius 22, slides up from the bottom edge. Status feed: dark pills with a glow check, latest full, previous at 45%, older hidden. Wallet pill cream → glow when the deposit returns.
- **Facts.** Four hairline columns: big display number (the lead in glow), subhead, one line. Also three of them sit in the hero at the right, counting up on load.
- **Line icons.** 160×160 symbols, stroke 4–5, round joins and caps, `fill: none`, `stroke: currentColor` set on the `<svg>` so `<use>` inherits it; accent parts carry `stroke="#9ed2ff"` as an attribute. No fills, no die-cut outline.
- **Chains.** Two instanced chains (`TorusGeometry` links stretched 1.5×, alternating 90°, laid along Catmull-Rom curves) in a fixed canvas behind the page. They slide with the scroll, sway slowly, the second one lights up over the catalog, both leave before the phone section. The hero yo-yo hangs on a chain laid along the Verlet rope every frame. The yo-yo returns on its chain in the final section.

## 6. Scenes (3D)

- Two canvases: the hero (yo-yo + its chain) and the world (fixed, chains + the returning yo-yo). Each renderer builds its own PMREM environment; a texture from one WebGL context is black in another.
- The yo-yo: a lathe from the profile in the code, two halves with a 0.12R gap, a chrome axle and a thin ice-blue light ring inside the gap. Hung at three quarters (`rotation Y 0.7, X -0.25`), it spins on its axis as the chain winds, leans with the chain, and turns slightly toward the pointer.
- Chain links: `TorusGeometry(0.16, 0.048)` scaled 1.5× along the tangent, pitch 0.3 × scale, alternating 90° plus a slow twist along the curve. Hero chain scale 0.95, world chains 1.2–1.35.
- Camera: fov 30 at z 20–22; the composition is a fixed shot, motion comes from the objects.
- Performance: pixel ratio capped at 1.5; one `gsap.ticker` for every canvas and for the DOM swings; loops return early when their scene is off screen; no backdrop blur over canvases; no SVG filters; the map is SVG, not WebGL.

## 7. Motion

- Easing: `--ease: cubic-bezier(0.2, 0.8, 0.2, 1)` for almost everything; `--spring: cubic-bezier(0.3, 1.5, 0.5, 1)` only for small chips popping in.
- Durations: 0.2–0.3s feedback, 0.45–0.6s state changes, 0.8–1.1s entrances, `expo.out` for anything that slams in.
- Scroll drives the scenes; time drives only idle life (twinkle, drift, flow).
- Page intro, in order: the yo-yo drops on its chain and bounces once → the background chain slides in and starts to sway → the wordmark slams letter by letter from below → the headline rises word by word → facts count up, buttons and nav fade in. About 2.5 s, skippable by scrolling.
- Entrances on scroll: one fade-and-rise with a small stagger per section. No parallax, no floating loops, no pulsing on things that are not live.
- `prefers-reduced-motion`: scenes render their final state, sticky scenes become static screens, nothing moves on scroll.
- Always keep layout stable: animate transform and opacity only.

## 8. Copy

- English default, Latvian at `/lv`, Russian at `/ru`. Plain words, no hype, no exclamation marks.
- Headlines say what Yoyo does for whom: "Rent anything from people nearby. It always comes back."
- Numbers that appear in UI are plausible and specific: `9 nearby`, `400 m`, `€12/day`, `3 days`, `€36`, `€40 deposit`, `48h`.
- Buttons are verbs: Find something, Lend an item, Open the catalog, Request to book, Log in, Sign up.
- Section labels: What is Yoyo, Catalog, The map, How it works, Safety.

## 9. Accessibility

- Contrast: cream on night 15:1; muted text stays at or above 4.5:1 for anything that must be read (use `rgba(244,241,230,.72)` for body, muted only for labels); glow on night 12:1; night on glow 12:1.
- Visible focus ring: `outline: 2px solid var(--glow); outline-offset: 3px` on every interactive element.
- Canvases are `aria-hidden`; every scene has its copy in the DOM (captions, steps) so the story reads without WebGL.
- Phone checks at 320 and 390px; no text under 11px; no horizontal scroll.

## 10. Quick start

```css
:root {
  --night: #0b0c10; --night-2: #13151c; --night-3: #1b1e27;
  --cream: #f4f1e6; --muted: rgba(244,241,230,.4); --line: rgba(244,241,230,.12);
  --glow: #9ed2ff; --blue: #4da2ff; --ink: #0b0c10;
  --font-display: 'Sofia Sans Extra Condensed', sans-serif; --font-ui: 'Onest', system-ui, sans-serif;
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1); --spring: cubic-bezier(0.3, 1.5, 0.5, 1);
  --r-chip: 16px; --r-button: 22px; --r-card: 24px; --r-panel: 32px;
}
```

Tailwind v4 (`apps/web/src/app/globals.css`):

```css
@theme {
  --color-night: #0b0c10; --color-night-2: #13151c; --color-night-3: #1b1e27;
  --color-cream: #f4f1e6; --color-glow: #9ed2ff; --color-blue: #4da2ff;
  --font-display: 'Sofia Sans Extra Condensed', sans-serif; --font-ui: 'Onest', system-ui, sans-serif;
  --ease-out-soft: cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

Light theme for product screens: invert the ramp (cream page, night text, `rgba(11,12,16,.12)` hairlines, `#ebe8dd` panels), keep glow as the accent (darken it to `#2f7fd0` when it is used as text on cream) and blue for "you". Scenes stay dark in both themes.

## 11. Agent prompt guide

When building any Yoyo screen: "Dark night ramp, cream text, dark chrome, one ice-blue light accent, no yellow. Sofia Sans Extra Condensed 900 uppercase for display, Onest for UI. Hairlines, radius by size, 4px grid. One bright moment per screen; the rest quiet. The string is the signature. Motion: `--ease`, transform and opacity only, scroll-driven scenes, reduced-motion fallback. No stickers, faces, gradients, glows, emoji or die-cut outlines. Copy in sentence case, verbs on buttons, plausible numbers. Check 320/390px and both themes."

## 12. Do / Don't

Do: one accent of light · dark chrome · hairlines · big display type · particles for scenes · pin widgets to what they describe · sentence case · tabular numbers · magnetic buttons · the string.

Don't: yellow or any second hue · pastel tiles · cartoon faces · die-cut stickers · gradient text · coloured glows on chrome · backdrop blur over canvases · SVG filters · `9999px` radii · uppercase tracked labels · emoji · exclamation marks.
