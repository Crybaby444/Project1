# Yoyo redesign — design (2026-11-10)

The owner's review of the live site (2026-11-09) and the brainstorming that followed. The owner chose to skip further questions ("делай"): what follows records their words as theirs and marks my calls as mine.

## Intent

The owner wants Yoyo to feel ten times better while keeping the concept (the Slush-like sticker world of DESIGN.md). Their words: "maximum interactivity, everything worked out to the smallest detail, uniqueness, filled with content", and "I want to enjoy every interaction". Design comes first; the other tasks follow.

## Decisions taken with the owner

- **Logo: option 1, "retro emblem"** (picked from three mockups): the yo-yo hero stands on the YOYO wordmark, a motto on an arc above, a ribbon below. The owner found the old logo "too simple".
- **Mascots:** retro rubber-hose characters (owner's references: retro mascot logos, cartoon faces, gloves and legs). In the mockups the owner played most with "living stickers" (option B); the logo makes the yo-yo the brand hero. My call: the yo-yo hero plus the living stickers as its cast.
- **Empty lists** must get a beautiful placeholder "like Going on", everywhere.

## The owner's full list, by stage

### Stage 1 — identity and characters (done in `feat/mascots-identity`)

- The emblem logo, the header logo (head + wordmark), the tab and app icons.
- Nine mascots in seven moods, with eyes that follow the pointer.
- `EmptyState` on every empty list (deals, my items and each of its filters, favourites, wallet, public profile, search, moderation), and mascots on the 404 and error pages.

### Stage 2 — navigation and chrome

- A top navigation of pages: "What is Yoyo", "Map", "Find / Catalog", and the rest of the main pages. Beautiful on every width.
- Theme and language are set only from the profile menu and the navigation. Remove them from the footer, and stop repeating them on the settings page.
- A custom language picker in the profile (not the native select).
- Buttons must not stick out of their frames while they animate (screen recording of 2026-11-09).
- Remove the marquee strips. Nothing on the site may be cut off at any width (the category marquee was clipped).

### Stage 3 — home page

- An intro animation when the home page opens (a fade from dark, or similar).
- Each block fills the screen: never two blocks on one screen.
- Unique details everywhere; content-rich.

### Stage 4 — catalog and app screens

- The catalog page (category cards) "looks terrible": redesign it.
- Polish the other app screens to the same bar.

### Stage 5 — icons and motion

- Redraw all icons in the mascot style.
- Varied animations: not the same spring everywhere.

### After the design (the owner's feature requests)

- Autocomplete on every input where it helps: city, address and the like.
- The address step of the listing builder autocompletes and drops the pin on the map by itself.
- Admin login opens an admin panel, not the site: statistics, moderation, control, SEO, traffic analysis.
- Listings are shown in the reader's language. When publishing, the owner can add translations to every site language, or get an automatic translation.
- Later: an interactive map of items, and a "scan" feature (the owner's 3D reference with square frames; my reading: frames that reveal colour on a grey object).

## Constraints

- DESIGN.md stays the base: black 1px outlines, pills, the six sticker colours, no gradients, no box-shadows (the documented tilt-shadow exception aside).
- Light and dark themes; English, Latvian and Russian (Latvian is proofread by the owner); 320px to wide screens with no horizontal scroll; WCAG AA; reduced motion leaves everything still and readable.
- Every stage ships as a PR, merged after green CI. When a release changes the API and the site together, the new API must be live on Render before the site goes out (incident of 2026-11-09).

## Left to the builder

The exact navigation list, the intro animation, the home blocks, the icon set and the per-component motion, within the constraints above. Show the owner a mockup in the browser before each big visual change.
