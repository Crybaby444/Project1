#!/usr/bin/env node
/* global document, window -- the page functions below run in the browser */
/**
 * Captures every screen of the web app (EN, light theme) as a layer tree for Penpot, at 1440 and 390.
 *
 *   node scripts/penpot/capture.mjs [--only <slug-substring>] [--bp desktop|phone] [--admin]
 *
 * Needs a running local web (WEB_URL, default http://localhost:3100) with its API and the local Postgres
 * (DATABASE, default yoyo_dev; psql on PATH). It never touches production. On its first run it makes a small
 * local scenario (three people, an item, a deal waiting for payment, a conversation) through the site's API and
 * keeps their ids in <out>/scenario.json, so a re-run shows the same people.
 *
 * Output (PENPOT_OUT, default ../../workspace/T-015/out relative to the repo's main checkout):
 *   screens/<slug>--<bp>.json   the layer tree (extract.js)
 *   images/<sha>.jpg            photos, canvases and maps cut from the page
 *   shots/<slug>--<bp>.png      a full-page screenshot to compare with
 *   index.json                  the list of screens, their sections and the library's tokens
 */
import { createRequire } from 'node:module';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const require = createRequire(path.join(repo, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');

const WEB = process.env.WEB_URL ?? 'http://localhost:3100';
const DB = process.env.DATABASE ?? 'yoyo_dev';
const OUT = path.resolve(process.env.PENPOT_OUT ?? path.join(repo, 'workspace/penpot-out'));
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const onlyBp = args.includes('--bp') ? args[args.indexOf('--bp') + 1] : null;
// The admin panel is postponed by the owner; `--admin` captures it anyway.
const withAdmin = args.includes('--admin');

const BREAKPOINTS = {
  desktop: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const PASSWORD = 'penpot local scenario only';

function psql(sql) {
  return execFileSync('psql', ['-h', 'localhost', '-d', DB, '-At', '-c', sql], { encoding: 'utf8' }).trim();
}

const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

function rigaDay(offset = 0) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Riga',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function ok(res, what) {
  if (!res.ok()) throw new Error(`${what}: ${res.status()} ${await res.text()}`);
  return res.json().catch(() => ({}));
}

const LOCALE_COOKIE = { name: 'NEXT_LOCALE', value: 'en', url: WEB };

async function newContext(browser, extra = {}) {
  const context = await browser.newContext({
    baseURL: WEB,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'Europe/Riga',
    ...extra,
  });
  await context.addCookies([LOCALE_COOKIE]);
  return context;
}

// ---- the local scenario -----------------------------------------------------------------------------

async function register(browser, name, username) {
  const context = await newContext(browser);
  const email = `${username}@penpot.local.test`;
  const res = await context.request.post('/api/v1/auth/register', {
    data: { email, password: PASSWORD, name, username, adult: true, dataConsent: true, locale: 'en' },
  });
  const body = await ok(res, `register ${username}`);
  const id = body.user?.id ?? psql(`select id from "User" where email='${email}'`);
  psql(`update "User" set "emailVerifiedAt"=now(), "identityVerifiedAt"=now() where id='${id}'`);
  return { context, email, id, username };
}

async function login(browser, email) {
  const context = await newContext(browser);
  await ok(
    await context.request.post('/api/v1/auth/login', { data: { email, password: PASSWORD } }),
    'login',
  );
  return context;
}

async function leafCategory(request) {
  const { categories } = await ok(await request.get('/api/v1/categories'), 'categories');
  const leaves = categories.flatMap((top) => top.children);
  return leaves.find((l) => l.slug.includes('drill') || l.slug.includes('tool')) ?? leaves[0];
}

function attributesFor(category) {
  const values = {};
  for (const a of category.attributes.filter((x) => x.required)) {
    if (a.type === 'SELECT') values[a.key] = a.options[0].value;
    else if (a.type === 'NUMBER') values[a.key] = 2;
    else if (a.type === 'BOOLEAN') values[a.key] = true;
    else values[a.key] = 'Charger';
  }
  return values;
}

async function listing(request, admin, { title, description, dailyCents, depositCents, photos, publish }) {
  const category = await leafCategory(request);
  const { listing } = await ok(
    await request.post('/api/v1/listings', {
      data: {
        categoryId: category.id,
        title,
        description,
        condition: 'GOOD',
        attributes: attributesFor(category),
        dailyCents,
        depositCents,
        city: 'Rīga',
        district: 'Centrs',
        lat: 56.9496,
        lng: 24.1052,
      },
    }),
    'create listing',
  );
  for (const photo of photos) {
    const buffer = await readFile(path.join(repo, 'apps/web/e2e/fixtures', photo));
    await ok(
      await request.post(`/api/v1/listings/${listing.id}/photos`, {
        multipart: { file: { name: photo, mimeType: 'image/jpeg', buffer } },
      }),
      'photo',
    );
  }
  if (publish) {
    await ok(await request.post(`/api/v1/listings/${listing.id}/submit`), 'submit');
    const { listing: fresh } = await ok(await admin.get(`/api/v1/listings/${listing.id}`), 'read listing');
    await ok(
      await admin.post(`/api/v1/admin/listings/${listing.id}/approve`, { data: { version: fresh.version } }),
      'approve',
    );
  }
  return listing.id;
}

async function step(request, id, event) {
  const { booking } = await ok(await request.get(`/api/v1/bookings/${id}`), 'read booking');
  return ok(
    await request.post(`/api/v1/bookings/${id}/events`, {
      headers: { 'Idempotency-Key': `penpot-${randomUUID()}` },
      data: { version: booking.version, event },
    }),
    `step ${event.type}`,
  );
}

async function makeScenario(browser) {
  const tag = Date.now().toString(36).slice(-5);
  const renter = await register(browser, 'Marta Kalniņa', `marta.${tag}`);
  const lender = await register(browser, 'Jānis Ozols', `janis.${tag}`);
  const staff = await register(browser, 'Ilze Admin', `ilze.${tag}`);
  psql(`update "User" set role='ADMIN', "staffRole"='OWNER' where id='${staff.id}'`);
  const admin = await login(browser, staff.email);

  const drill = await listing(lender.context.request, admin.request, {
    title: 'Bosch cordless drill with two batteries',
    description:
      'A strong 18 V drill with two batteries, a charger and a case of bits. Good for shelves and IKEA.',
    dailyCents: 900,
    depositCents: 6000,
    photos: ['item.jpg', 'item-2.jpg'],
    publish: true,
  });
  const own = await listing(renter.context.request, admin.request, {
    title: 'Camping tent for four',
    description: 'A light four-person tent, packed and dry, with pegs and a footprint.',
    dailyCents: 1200,
    depositCents: 8000,
    photos: ['item-2.jpg'],
    publish: true,
  });
  const draft = await listing(renter.context.request, admin.request, {
    title: 'Electric scooter',
    description: 'A scooter for the city, 25 km on one charge.',
    dailyCents: 1500,
    depositCents: 10000,
    photos: ['item.jpg'],
    publish: false,
  });

  // The renter's wallet, a request, and both signatures: the deal waits for the renter to pay.
  const token = await ok(
    await renter.context.request.post('/api/v1/payments/card-tokens', {
      data: { number: '4242424242424242', expMonth: 12, expYear: 2034, cvc: '123', holder: 'Marta Kalnina' },
    }),
    'card token',
  );
  await ok(
    await renter.context.request.post('/api/v1/wallet/top-ups', {
      headers: { 'Idempotency-Key': `penpot-${randomUUID()}` },
      data: { amountCents: 20000, cardToken: token.token },
    }),
    'top up',
  );
  const { booking } = await ok(
    await renter.context.request.post('/api/v1/bookings', {
      data: { listingId: drill, start: rigaDay(2), end: rigaDay(4) },
    }),
    'booking',
  );
  await step(lender.context.request, booking.id, { type: 'ACCEPT' });
  await step(renter.context.request, booking.id, { type: 'SIGN' });
  await step(lender.context.request, booking.id, { type: 'SIGN' });

  // A conversation about the drill.
  const { conversation } = await ok(
    await renter.context.request.post(`/api/v1/listings/${drill}/conversation`),
    'conversation',
  );
  const say = (who, text) =>
    who
      .post(`/api/v1/conversations/${conversation.id}/messages`, { data: { text } })
      .then((res) => ok(res, 'message'));
  await say(renter.context.request, 'Hi! Is the drill free this weekend? I need it for two shelves.');
  await say(lender.context.request, 'Hi Marta, yes it is. Both batteries are charged.');
  await say(renter.context.request, 'Great, I have sent the request. Can I pick it up on Saturday morning?');
  await say(lender.context.request, 'Saturday at 10 works. I am near the Central Market.');

  await renter.context.request.put(`/api/v1/me/favorites/${drill}`);

  const shop = psql(`select id from "Shop" order by "createdAt" limit 1`) || null;
  const scenario = {
    renter: { email: renter.email, id: renter.id },
    lender: { email: lender.email, id: lender.id },
    staff: { email: staff.email, id: staff.id },
    drill,
    own,
    draft,
    booking: booking.id,
    conversation: conversation.id,
    shop,
  };
  for (const c of [renter.context, lender.context, staff.context, admin]) await c.close();
  return scenario;
}

// ---- the screens ------------------------------------------------------------------------------------

function screens(s) {
  const adminRoutes = [
    ['admin', '/admin'],
    ['admin/activity', '/admin/activity'],
    ['admin/audit', '/admin/audit'],
    ['admin/categories', '/admin/categories'],
    ['admin/deals', '/admin/deals'],
    ['admin/deals/[id]', `/admin/deals/${s.booking}`],
    ['admin/disputes', '/admin/disputes'],
    ['admin/disputes/[id]', null],
    ['admin/identity', '/admin/identity'],
    ['admin/listings', '/admin/listings'],
    ['admin/money', '/admin/money'],
    ['admin/reports', '/admin/reports'],
    ['admin/security', '/admin/security'],
    ['admin/seo', '/admin/seo'],
    ['admin/settings', '/admin/settings'],
    ['admin/staff', '/admin/staff'],
    ['admin/system', '/admin/system'],
    ['admin/traffic', '/admin/traffic'],
    ['admin/users', '/admin/users'],
    ['admin/users/[id]', `/admin/users/${s.lender.id}`],
  ];
  const dispute = psql(`select id from "Booking" where status='DISPUTED' order by "updatedAt" desc limit 1`);
  adminRoutes[7][1] = dispute ? `/admin/disputes/${dispute}` : null;
  const firstCategory = psql(
    `select slug from "Category" where "parentId" is null order by "sortOrder" limit 1`,
  );
  return [
    // Home and the catalog
    ['01 Home', 'home (/)', '/', 'visitor'],
    ['02 Catalog', 'c', '/c', 'visitor'],
    ['02 Catalog', 'c/[slug]', `/c/${firstCategory || 'electronics'}`, 'visitor'],
    ['02 Catalog', 'search', '/search?q=drill', 'visitor'],
    // An item
    ['03 Listing', 'listings/[id]', `/listings/${s.drill}`, 'user'],
    [
      '03 Listing',
      'items/[id]/book',
      `/items/${s.drill}/book?start=${rigaDay(9)}&end=${rigaDay(11)}`,
      'user',
    ],
    ['03 Listing', 'listing-gone', '/listing-gone', 'visitor'],
    // Lending
    ['04 Create listing', 'listings/new', '/listings/new', 'user'],
    ['04 Create listing', 'listings/[id]/edit', `/listings/${s.draft}/edit`, 'user'],
    // Deals
    ['05 Deals', 'bookings', '/bookings', 'user'],
    ['05 Deals', 'bookings/[id]', `/bookings/${s.booking}`, 'user'],
    ['05 Deals', 'wallet', '/wallet', 'user'],
    // Messages
    ['06 Messages', 'messages', '/messages', 'user'],
    ['06 Messages', 'messages/[id]', `/messages/${s.conversation}`, 'user'],
    ['06 Messages', 'notifications', '/notifications', 'user'],
    // People
    ['07 Profile', 'u/[id] (own)', `/u/${s.renter.id}`, 'user'],
    ['07 Profile', 'u/[id]', `/u/${s.lender.id}`, 'visitor'],
    ['07 Profile', 'shops/[id]', s.shop ? `/shops/${s.shop}` : null, 'visitor', 'no shop in the local data'],
    // Settings
    ['08 Settings', 'settings', '/settings', 'user'],
    ['08 Settings', 'settings/notifications', '/settings/notifications', 'user'],
    ['08 Settings', 'settings/security', '/settings/security', 'user'],
    ['08 Settings', 'verify-identity', '/verify-identity', 'user'],
    // Signing in
    ['09 Auth', 'login', '/login', 'visitor'],
    ['09 Auth', 'register', '/register', 'visitor'],
    ['09 Auth', 'forgot-password', '/forgot-password', 'visitor'],
    ['09 Auth', 'reset-password', '/reset-password?token=penpot-preview', 'visitor'],
    ['09 Auth', 'verify-email', '/verify-email?token=penpot-preview', 'visitor'],
    // Pages to read
    ['10 Static', 'what-is-yoyo', '/what-is-yoyo', 'visitor'],
    ['10 Static', 'how-it-works', null, 'visitor', 'redirects to /what-is-yoyo'],
    ['10 Static', 'faq', '/faq', 'visitor'],
    ['10 Static', 'terms', '/terms', 'visitor'],
    ['10 Static', 'privacy', '/privacy', 'visitor'],
    ['10 Static', 'cookies', '/cookies', 'visitor'],
    ['10 Static', '404', '/this-page-does-not-exist', 'visitor'],
    ['10 Static', 'styleguide', null, 'visitor', 'hidden unless NEXT_PUBLIC_SHOW_STYLEGUIDE=true (404 here)'],
    ['07 Profile', 'dashboard/[[...section]]', null, 'user', 'redirects to the own profile (u/[id])'],
    // The admin panel
    ...adminRoutes.map(([route, url]) =>
      withAdmin
        ? ['11 Admin', route, url, 'admin']
        : ['11 Admin', route, null, 'admin', 'postponed by owner'],
    ),
  ].map(([section, route, url, who, reason]) => ({
    section: PAGE[route] || section,
    route,
    url,
    who,
    reason: reason ?? 'no local data for this address',
    slug:
      route
        .replace(/[[\]()]/g, '')
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '') || 'home',
  }));
}

/**
 * Penpot pages. A page holds at most four screens (eight boards, desktop + phone): a page with every admin
 * table on it froze the owner's computer. Sections with more screens are split into named sub-pages.
 */
const PAGE = {
  login: '09 Auth / Sign in',
  register: '09 Auth / Sign in',
  'forgot-password': '09 Auth / Sign in',
  'reset-password': '09 Auth / Email links',
  'verify-email': '09 Auth / Email links',
  'what-is-yoyo': '10 Static / About',
  faq: '10 Static / About',
  404: '10 Static / About',
  terms: '10 Static / Legal',
  privacy: '10 Static / Legal',
  cookies: '10 Static / Legal',
  admin: '11 Admin / Overview',
  'admin/activity': '11 Admin / Overview',
  'admin/audit': '11 Admin / Overview',
  'admin/traffic': '11 Admin / Overview',
  'admin/deals': '11 Admin / Deals',
  'admin/deals/[id]': '11 Admin / Deals',
  'admin/disputes': '11 Admin / Deals',
  'admin/disputes/[id]': '11 Admin / Deals',
  'admin/users': '11 Admin / Users',
  'admin/users/[id]': '11 Admin / Users',
  'admin/identity': '11 Admin / Users',
  'admin/staff': '11 Admin / Users',
  'admin/listings': '11 Admin / Listings',
  'admin/categories': '11 Admin / Listings',
  'admin/reports': '11 Admin / Listings',
  'admin/money': '11 Admin / Money and SEO',
  'admin/seo': '11 Admin / Money and SEO',
  'admin/security': '11 Admin / System',
  'admin/settings': '11 Admin / System',
  'admin/system': '11 Admin / System',
};

/** Names of the colour tokens of the light theme, as written in tokens.css (minus motion and radii). */
async function tokenNames() {
  const css = await readFile(path.join(repo, 'apps/web/src/styles/tokens.css'), 'utf8');
  const light = css.split("[data-theme='dark']")[0];
  const names = [...light.matchAll(/--([a-z0-9-]+)\s*:/g)].map((m) => m[1]);
  return [...new Set(names)].filter((n) => !/^(dur-|radius-|ease-|sheet-shadow|pop-shadow)/.test(n));
}

// ---- capture ----------------------------------------------------------------------------------------

const HIDE_DEV = `
  nextjs-portal, [data-nextjs-toast], [data-next-badge-root], #__next-build-watcher { display: none !important; }
`;
const ONLY_IMAGES = `
  *, *::before, *::after { visibility: hidden !important; caret-color: transparent !important; }
  [data-pp-img], [data-pp-img] * { visibility: visible !important; }
  html, body { background: transparent !important; }
`;

/**
 * Long lists and tables keep a representative slice: the first rows, then one line saying how many were
 * left out. Hundreds of identical rows made the Penpot pages too heavy to open.
 */
const KEEP_ROWS = 8;
/* global HTMLElement */
function sliceLongLists(keep) {
  let cut = 0;
  for (const el of [...document.querySelectorAll('body *')]) {
    if (!(el instanceof HTMLElement) || el.closest('svg,select,[data-pp-slice]')) continue;
    const kids = [...el.children];
    if (kids.length <= 15) continue;
    const first = kids[0];
    // Prose (paragraphs, headings) is never cut: only repeated rows, items and cards.
    if (/^(P|H[1-6]|SPAN|BR|LABEL|DT|DD|STRONG|EM)$/.test(first.tagName)) continue;
    const same = kids.filter((k) => k.tagName === first.tagName && k.className === first.className);
    if (same.length < kids.length * 0.8) continue;
    const extra = same.slice(keep);
    for (const k of extra) k.remove();
    const note = document.createElement(
      first.tagName === 'TR' ? 'tr' : first.tagName === 'LI' ? 'li' : 'div',
    );
    note.setAttribute('data-pp-slice', '');
    const text = `+ ${extra.length} more (slice for Penpot)`;
    if (first.tagName === 'TR') {
      const td = document.createElement('td');
      td.colSpan = first.children.length || 1;
      td.textContent = text;
      td.style.padding = '12px 16px';
      note.append(td);
    } else {
      note.textContent = text;
      note.style.padding = '12px 16px';
    }
    note.style.opacity = '0.6';
    note.style.listStyle = 'none';
    el.append(note);
    cut += extra.length;
  }
  return cut;
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  // Scroll the whole page once so lazy photos load, then come back to the top.
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page
    .waitForFunction(() => [...document.images].every((img) => img.complete), null, { timeout: 8000 })
    .catch(() => {});
  await page.waitForTimeout(900);
}

async function captureScreen(page, screen, bp, extractSource, names, signedIn) {
  const response = await page.goto(screen.url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.addStyleTag({ content: HIDE_DEV });
  await settle(page);
  const sliced = await page.evaluate(sliceLongLists, KEEP_ROWS);
  if (sliced) await page.waitForTimeout(300);
  const finalUrl = new URL(page.url());
  const tree = await page.evaluate(
    ([source, opts]) => {
      const fn = new Function(`${source}; return extractPage;`)();
      return fn(opts);
    },
    [extractSource, { tokenNames: names, bp, signedIn }],
  );
  tree.route = screen.route;
  tree.url = screen.url;
  tree.finalUrl = finalUrl.pathname + finalUrl.search;
  tree.status = response?.status() ?? 0;
  tree.bp = bp;
  tree.sliced = sliced;

  await page.screenshot({ path: path.join(OUT, 'shots', `${screen.slug}--${bp}.png`), fullPage: true });

  // Photos, canvases and maps: everything else hidden, each cut out by its own box.
  if (tree.images.length) {
    const style = await page.addStyleTag({ content: ONLY_IMAGES });
    for (const img of tree.images) {
      if (img.w < 2 || img.h < 2) continue;
      const clip = {
        x: Math.max(0, img.x),
        y: Math.max(0, img.y),
        width: Math.min(img.w, tree.width - Math.max(0, img.x)),
        height: Math.min(img.h, tree.height - Math.max(0, img.y)),
      };
      if (clip.width < 2 || clip.height < 2) continue;
      // Only this image is visible while it is cut out (others may overlap it).
      await page.evaluate((id) => {
        for (const el of document.querySelectorAll('[data-pp-img]'))
          el.style.setProperty(
            'visibility',
            el.getAttribute('data-pp-img') === String(id) ? 'visible' : 'hidden',
            'important',
          );
      }, img.id);
      const buffer = await page
        .screenshot({ clip, fullPage: true, type: 'jpeg', quality: 88 })
        .catch(() => null);
      if (!buffer) continue;
      const sha = createHash('sha1').update(buffer).digest('hex').slice(0, 16);
      const file = `${sha}.jpg`;
      if (!(await exists(path.join(OUT, 'images', file))))
        await writeFile(path.join(OUT, 'images', file), buffer);
      img.file = file;
    }
    await style.evaluate((el) => el.remove());
  }
  await writeFile(path.join(OUT, 'screens', `${screen.slug}--${bp}.json`), JSON.stringify(tree));
  return tree;
}

async function main() {
  for (const dir of ['screens', 'images', 'shots']) await mkdir(path.join(OUT, dir), { recursive: true });
  const browser = await chromium.launch();
  const scenarioFile = path.join(OUT, 'scenario.json');
  let scenario;
  if (await exists(scenarioFile)) scenario = JSON.parse(await readFile(scenarioFile, 'utf8'));
  else {
    scenario = await makeScenario(browser);
    await writeFile(scenarioFile, JSON.stringify(scenario, null, 2));
  }
  const all = screens(scenario);
  const extractSource = await readFile(path.join(here, 'extract.js'), 'utf8');
  const names = await tokenNames();

  const indexFile = path.join(OUT, 'index.json');
  const index = (await exists(indexFile))
    ? JSON.parse(await readFile(indexFile, 'utf8'))
    : { screens: {}, tokens: [], skipped: [] };
  index.skipped = [];

  for (const [bp, device] of Object.entries(BREAKPOINTS)) {
    if (onlyBp && bp !== onlyBp) continue;
    const contexts = {
      visitor: await newContext(browser, device),
      user: await newContext(browser, device),
      admin: await newContext(browser, device),
    };
    for (const [who, email] of [
      ['user', scenario.renter.email],
      ['admin', scenario.staff.email],
    ]) {
      await ok(
        await contexts[who].request.post('/api/v1/auth/login', { data: { email, password: PASSWORD } }),
        `login ${who}`,
      );
    }
    for (const screen of all) {
      if (!screen.url) {
        index.skipped.push({ route: screen.route, bp, reason: screen.reason });
        delete index.screens[`${screen.slug}--${bp}`];
        continue;
      }
      if (only && !screen.slug.includes(only)) continue;
      const page = await contexts[screen.who].newPage();
      try {
        const t0 = Date.now();
        const tree = await captureScreen(page, screen, bp, extractSource, names, screen.who !== 'visitor');
        index.screens[`${screen.slug}--${bp}`] = {
          section: screen.section,
          route: screen.route,
          slug: screen.slug,
          bp,
          url: screen.url,
          finalUrl: tree.finalUrl,
          status: tree.status,
          width: tree.width,
          height: tree.height,
          who: screen.who,
        };
        if (tree.tokens.length) index.tokens = tree.tokens;
        console.log(
          `${bp.padEnd(7)} ${screen.route.padEnd(26)} ${tree.status} ${tree.width}x${tree.height} ` +
            `${tree.images.length} img  ${((Date.now() - t0) / 1000).toFixed(1)}s  → ${tree.finalUrl}${tree.sliced ? `  (sliced ${tree.sliced})` : ''}`,
        );
      } catch (error) {
        console.error(`${bp} ${screen.route}: ${error.message}`);
        index.skipped.push({ route: screen.route, bp, reason: String(error.message).slice(0, 200) });
      } finally {
        await page.close();
      }
    }
    for (const c of Object.values(contexts)) await c.close();
  }
  index.order = all.map((s) => s.slug);
  index.capturedAt = new Date().toISOString();
  index.blocks = await markRepeatedBlocks(index);
  await writeFile(indexFile, JSON.stringify(index, null, 2));
  await browser.close();
}

/** Blocks that hold a whole page part (they contain the header, footer or tab bar) never become one component. */
const SHELLS = /^(Header|Footer|Tab bar) \//;
/** A block taller than this is a page section, not a reusable block. */
const MAX_BLOCK_H = 800;

/**
 * Every app component (its React name, `rc`) that is found on two or more routes becomes a Penpot
 * component: its outermost occurrences get `comp: "<name> / <breakpoint>"`, and the plugin makes one main
 * per shape of it and an instance per occurrence. Runs over every screen on disk, so a partial capture
 * (`--only`) still sees the others. Returns the list of kinds, with the ones left as groups and why.
 */
async function markRepeatedBlocks(index) {
  const trees = new Map();
  for (const id of Object.keys(index.screens))
    trees.set(id, JSON.parse(await readFile(path.join(OUT, 'screens', `${id}.json`), 'utf8')));
  const hasShell = (n) => (n.children || []).some((c) => (c.comp && SHELLS.test(c.comp)) || hasShell(c));
  const kinds = new Map();
  // Every app component outside the header, footer, tab bar, buttons and fields (those are components already).
  const each = (list, inside, fn) => {
    for (const n of list) {
      if (n.t !== 'box') continue;
      if (!inside && !n.comp && n.rc) fn(n);
      each(n.children || [], inside || Boolean(n.comp), fn);
    }
  };
  for (const [id, tree] of trees) {
    const route = index.screens[id].route;
    each(tree.children, false, (n) => {
      const k = kinds.get(n.rc) || { routes: new Set(), maxH: 0, shell: false, count: 0 };
      k.routes.add(route);
      k.maxH = Math.max(k.maxH, n.h);
      k.shell = k.shell || hasShell(n);
      k.count++;
      kinds.set(n.rc, k);
    });
  }
  const blocks = { components: [], groups: [] };
  const take = new Set();
  for (const [name, k] of [...kinds].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (k.routes.size < 2) continue;
    if (k.shell) blocks.groups.push({ name, why: 'holds the header, footer or tab bar (a page shell)' });
    else if (k.maxH > MAX_BLOCK_H)
      blocks.groups.push({ name, why: `a page section up to ${Math.round(k.maxH)}px tall` });
    else {
      take.add(name);
      blocks.components.push({ name, routes: k.routes.size, count: k.count });
    }
  }
  // Mark them, outermost first: a marked block's inner app components stay part of it.
  const mark = (list, inside, bp) => {
    for (const n of list) {
      if (n.t !== 'box') continue;
      if (!inside && !n.comp && n.rc && take.has(n.rc)) n.comp = `${n.rc} / ${bp}`;
      mark(n.children || [], inside || Boolean(n.comp), bp);
    }
  };
  for (const [id, tree] of trees) {
    mark(tree.children, false, id.split('--').pop());
    await writeFile(path.join(OUT, 'screens', `${id}.json`), JSON.stringify(tree));
  }
  console.log(
    `repeated blocks: ${blocks.components.length} components, ${blocks.groups.length} left as groups`,
  );
  return blocks;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
