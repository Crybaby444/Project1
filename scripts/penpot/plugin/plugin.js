/* global penpot */
/**
 * YOYO → Penpot. Builds the screens captured by capture.mjs as editable Penpot layers:
 * boards (blocks), texts, vector icons and image fills, plus a library (colours from the app's tokens,
 * text styles, components for buttons, inputs, cards, the header, the footer and the tab bar).
 *
 * The plugin's own window (ui.html) fetches the captured data from the local server (serve.mjs) and
 * passes it here; this code never reaches the network itself.
 */

const ORIGIN = 'http://localhost:4410';
penpot.ui.open('YOYO import', `${ORIGIN}/ui.html`, {
  width: 340,
  height: 520,
});

// ---- talking to the window ------------------------------------------------------------------------
const pending = new Map();
let seq = 0;
function ask(kind, path) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    penpot.ui.sendMessage({ type: 'fetch', id, kind, path });
  });
}
function log(text) {
  penpot.ui.sendMessage({ type: 'log', text });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

penpot.ui.onMessage(async (msg) => {
  if (msg.type === 'data') {
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    if (!p) return;
    if (msg.error) p.reject(new Error(msg.error));
    else p.resolve(msg.data);
    return;
  }
  if (msg.type === 'run') {
    try {
      await commands[msg.cmd](msg.arg);
      log(`done: ${msg.cmd} ${msg.arg ?? ''}`);
    } catch (error) {
      log(`ERROR ${msg.cmd}: ${error && error.stack ? error.stack : error}`);
    }
    penpot.ui.sendMessage({ type: 'idle' });
  }
});

// ---- library: colours ---------------------------------------------------------------------------
const CORE = [
  'ink',
  'canvas',
  'surface',
  'band',
  'mist',
  'accent',
  'accent-soft',
  'accent-fg',
  'cta-bg',
  'cta-fg',
  'moment-bg',
  'moment-fg',
  'moment-surface',
  'danger',
  'glow',
  'chrome',
  'night',
  'night-dim',
  'paper',
  'blue-deep',
  'blue-ice',
  'turn-bg',
  'turn-fg',
  'sheet-bg',
];
let colorByHex = null;
function libraryColors() {
  if (colorByHex) return colorByHex;
  colorByHex = new Map();
  const colors = penpot.library.local.colors;
  const rank = (c) => {
    const i = CORE.indexOf(c.name);
    return i === -1 ? 100 : i;
  };
  for (const c of [...colors].sort((a, b) => rank(a) - rank(b))) {
    const key = `${String(c.color).toLowerCase()}|${c.opacity ?? 1}`;
    if (!colorByHex.has(key)) colorByHex.set(key, c);
  }
  return colorByHex;
}
function fillOf(c) {
  if (!c) return null;
  const lib = libraryColors().get(`${c.c}|${c.o}`);
  if (lib) return lib.asFill();
  const solid = libraryColors().get(`${c.c}|1`);
  if (solid) return { ...solid.asFill(), fillOpacity: c.o };
  return { fillColor: c.c, fillOpacity: c.o };
}
function strokeOf(c, width) {
  const base = { strokeWidth: width, strokeAlignment: 'inner', strokeStyle: 'solid' };
  const lib = libraryColors().get(`${c.c}|1`);
  if (lib) return { ...lib.asStroke(), ...base, strokeOpacity: c.o };
  return { ...base, strokeColor: c.c, strokeOpacity: c.o };
}

async function ensureColors(tokens) {
  const have = new Map(penpot.library.local.colors.map((c) => [c.name, c]));
  for (const t of tokens) {
    let c = have.get(t.name);
    if (!c) {
      c = penpot.library.local.createColor();
      c.name = t.name;
    }
    c.path = CORE.includes(t.name) ? 'tokens' : 'tokens / more';
    c.color = t.c;
    c.opacity = t.o;
  }
  colorByHex = null;
}

// ---- library: text styles -----------------------------------------------------------------------
const fontCache = new Map();
function fontFor(family) {
  if (!fontCache.has(family)) {
    const f = penpot.fonts.findByName(family) || penpot.fonts.findAllByName(family)[0] || null;
    if (!f) log(`font not found: ${family}`);
    fontCache.set(family, f);
  }
  return fontCache.get(family);
}
function variantFor(font, weight, italic) {
  if (!font) return undefined;
  const want = italic ? 'italic' : 'normal';
  const vs = font.variants || [];
  return (
    vs.find((v) => String(v.fontWeight) === String(weight) && (v.fontStyle || 'normal') === want) ||
    vs.find((v) => String(v.fontWeight) === String(weight)) ||
    vs.find((v) => v.fontVariantId === 'regular') ||
    vs[0]
  );
}

const typoCache = new Map();
function typographyFor(name, path, run) {
  const key = `${path}/${name}`;
  if (typoCache.has(key)) return typoCache.get(key);
  // Compare without the spaces Penpot puts around "/" in names and paths.
  let t = penpot.library.local.typographies.find((x) => norm(`${x.path}/${x.name}`) === norm(key));
  if (!t) {
    t = penpot.library.local.createTypography();
    t.name = name;
    t.path = path;
    const font = fontFor(run.font);
    if (font) t.setFont(font, variantFor(font, run.weight, run.italic));
    t.fontSize = String(run.size);
    t.lineHeight = String(run.lh);
    t.letterSpacing = String(run.ls);
    if (run.transform === 'uppercase') t.textTransform = 'uppercase';
  }
  typoCache.set(key, t);
  return t;
}
const BODY_SIZES = new Set([12, 14, 16, 18, 20, 24]);
function typographyOf(node, bp) {
  const run = node.runs[0];
  if (node.role) return typographyFor(node.role, `yoyo / ${bp}`, run);
  if (run.font === 'Onest' && BODY_SIZES.has(run.size) && !run.transform)
    return typographyFor(`text-${run.size} / ${run.weight}`, 'yoyo / body', run);
  return null;
}

// ---- images --------------------------------------------------------------------------------------
const imageCache = new Map();
async function imageData(file) {
  if (!imageCache.has(file)) {
    imageCache.set(
      file,
      (async () => {
        const bytes = await ask('bytes', `out/images/${file}`);
        return penpot.uploadMediaData(file, bytes, 'image/jpeg');
      })(),
    );
  }
  return imageCache.get(file);
}

// ---- building shapes ------------------------------------------------------------------------------
function place(shape, node, origin, w = node.w, h = node.h) {
  shape.x = origin.x + node.x;
  shape.y = origin.y + node.y;
  if (w > 0 && h > 0) shape.resize(Math.max(0.5, w), Math.max(0.5, h));
}

function styleBox(board, node) {
  board.fills = node.fill ? [fillOf(node.fill)] : [];
  board.strokes = node.stroke ? [strokeOf(node.stroke, node.stroke.w)] : [];
  const [tl, tr, br, bl] = node.radius || [0, 0, 0, 0];
  if (tl === tr && tr === br && br === bl) board.borderRadius = tl;
  else {
    board.borderRadiusTopLeft = tl;
    board.borderRadiusTopRight = tr;
    board.borderRadiusBottomRight = br;
    board.borderRadiusBottomLeft = bl;
  }
  board.shadows = (node.shadows || []).map((s) => ({
    style: s.inset ? 'inner-shadow' : 'drop-shadow',
    offsetX: s.x,
    offsetY: s.y,
    blur: s.blur,
    spread: s.spread,
    hidden: false,
    color: { color: s.c, opacity: s.o },
  }));
  if (node.opacity < 1) board.opacity = node.opacity;
}

function sideRects(node) {
  return (node.sides || []).map((s) => {
    const r = penpot.createRectangle();
    r.name = `border-${s.side}`;
    const x = s.side === 'right' ? node.x + node.w - s.w : node.x;
    const y = s.side === 'bottom' ? node.y + node.h - s.w : node.y;
    const w = s.side === 'top' || s.side === 'bottom' ? node.w : s.w;
    const h = s.side === 'left' || s.side === 'right' ? node.h : s.w;
    r.fills = [fillOf(s)];
    return [r, { x, y }, w, h];
  });
}

function applyRun(target, run) {
  const font = fontFor(run.font);
  if (font) {
    if (target.type === 'text') font.applyToText(target, variantFor(font, run.weight, run.italic));
    else font.applyToRange(target, variantFor(font, run.weight, run.italic));
  }
  target.fontSize = String(run.size);
  target.lineHeight = String(run.lh);
  target.letterSpacing = String(run.ls);
  target.textTransform =
    run.transform === 'uppercase' || run.transform === 'lowercase' ? run.transform : null;
  if (run.deco === 'underline' || run.deco === 'line-through') target.textDecoration = run.deco;
  target.fills = [fillOf({ c: run.c, o: run.o })];
}

function buildText(node, origin, bp) {
  const chars = node.runs.map((r) => r.s).join('');
  const t = penpot.createText(chars);
  if (!t) return null;
  t.name = node.name || chars.slice(0, 40);
  applyRun(t, node.runs[0]);
  const typo = typographyOf(node, bp);
  if (typo) t.applyTypography(typo);
  // Applying a text style resets the colour: set the run's again.
  t.fills = [fillOf({ c: node.runs[0].c, o: node.runs[0].o })];
  let start = node.runs[0].s.length;
  for (const run of node.runs.slice(1)) {
    const end = start + run.s.length;
    if (end > start) applyRun(t.getRange(start, end), run);
    start = end;
  }
  t.align = ['left', 'center', 'right', 'justify'].includes(node.align) ? node.align : 'left';
  // Single lines get a little air so a slightly wider font never wraps; their anchor stays put.
  let w = node.w;
  let x = node.x;
  if (!node.multi && !node.fixedWidth) {
    const extra = Math.max(4, node.w * 0.06);
    w = node.w + extra;
    if (t.align === 'center') x = node.x - extra / 2;
    else if (t.align === 'right') x = node.x - extra;
  }
  return { t, x, w };
}

async function buildImage(node, origin, parent) {
  const r = penpot.createRectangle();
  r.name = node.name;
  parent.appendChild(r);
  place(r, node, origin);
  const [tl, tr, br, bl] = node.radius || [0, 0, 0, 0];
  if (tl === tr && tr === br && br === bl) r.borderRadius = tl;
  else
    Object.assign(r, {
      borderRadiusTopLeft: tl,
      borderRadiusTopRight: tr,
      borderRadiusBottomRight: br,
      borderRadiusBottomLeft: bl,
    });
  if (node.file) {
    try {
      r.fills = [{ fillOpacity: 1, fillImage: await imageData(node.file) }];
    } catch (e) {
      log(`image ${node.file}: ${e}`);
      r.fills = [{ fillColor: '#dcd6c4', fillOpacity: 1 }];
    }
  } else r.fills = [{ fillColor: '#dcd6c4', fillOpacity: 1 }];
  if (node.opacity < 1) r.opacity = node.opacity;
  return r;
}

function buildSvg(node, origin, parent) {
  let g = null;
  try {
    g = penpot.createShapeFromSvg(node.markup);
  } catch (e) {
    log(`svg: ${e}`);
  }
  if (!g) return null;
  g.name = node.name;
  parent.appendChild(g);
  place(g, node, origin);
  return g;
}

// ---- components -----------------------------------------------------------------------------------
function signature(node) {
  const walk = (n) => {
    if (n.t === 'box')
      return `b(${n.fill ? n.fill.c + n.fill.o : '-'},${n.stroke ? n.stroke.c : '-'},${(n.sides || []).length}:${(n.children || []).map(walk).join('')})`;
    return n.t[0];
  };
  return `${node.comp}#${walk(node)}`;
}

let compBySig = null;
/**
 * Components by signature. The signature is stored on each main board of the "Components" board on
 * "00 Library" (plugin data on a library component itself does not survive a reload).
 */
function componentIndex() {
  if (compBySig) return compBySig;
  compBySig = new Map();
  const lib = penpot.currentFile.pages.find((p) => p.name === '00 Library');
  const holder = lib && (lib.root.children || []).find((b) => b.name === 'Components');
  for (const main of holder ? holder.children || [] : []) {
    try {
      const sig = main.getPluginData('sig');
      const comp = main.isComponentMainInstance() ? main.component() : null;
      if (sig && comp && !compBySig.has(sig)) compBySig.set(sig, comp);
    } catch (e) {
      log(`component index: ${e}`);
    }
  }
  if (!compBySig.size && holder)
    log(`component index: no signatures on ${(holder.children || []).length} mains`);
  return compBySig;
}

/** Paths ("0.2.1") of a node's descendants, in the order build() creates them. */
function keyed(node, key, out) {
  out.set(key, node);
  (node.children || []).forEach((c, i) => keyed(c, `${key}.${i}`, out));
  return out;
}

async function overrideInstance(inst, node, origin) {
  const shapes = new Map();
  const collect = (s) => {
    const k = s.getPluginData('k');
    if (k) shapes.set(k, s);
    if (s.children) s.children.forEach(collect);
  };
  collect(inst);
  const nodes = keyed(node, '0', new Map());
  for (const [k, n] of nodes) {
    const s = shapes.get(k);
    if (!s || k === '0') continue;
    if (n.t === 'text') {
      const chars = n.runs.map((r) => r.s).join('');
      if (s.characters !== chars) s.characters = chars;
    }
    if (n.t === 'img' && n.file) {
      try {
        s.fills = [{ fillOpacity: 1, fillImage: await imageData(n.file) }];
      } catch {
        /* keep the main's photo */
      }
    }
    s.x = origin.x + n.x;
    s.y = origin.y + n.y;
  }
}

// ---- the builder ----------------------------------------------------------------------------------
let stats = null;
async function build(node, parent, origin, ctx) {
  stats[node.t] = (stats[node.t] || 0) + 1;
  if (node.t === 'text') {
    const made = buildText(node, origin, ctx.bp);
    if (!made) return null;
    const { t, x, w } = made;
    parent.appendChild(t);
    t.growType = 'fixed';
    place(t, { ...node, x }, origin, w, node.h);
    t.growType = node.clip ? 'fixed' : 'auto-height';
    if (ctx.key) t.setPluginData('k', ctx.key);
    return t;
  }
  if (node.t === 'svg') {
    const g = buildSvg(node, origin, parent);
    if (g && ctx.key) g.setPluginData('k', ctx.key);
    return g;
  }
  if (node.t === 'img') {
    const r = await buildImage(node, origin, parent);
    if (ctx.key) r.setPluginData('k', ctx.key);
    return r;
  }
  // A box. A known component outside a main becomes an instance.
  if (node.comp && !ctx.inComponent && ctx.useComponents) {
    const comp = componentIndex().get(signature(node));
    if (!comp) stats.unmatched = (stats.unmatched || 0) + 1;
    if (comp) {
      const inst = comp.instance();
      parent.appendChild(inst);
      inst.x = origin.x + node.x;
      inst.y = origin.y + node.y;
      if (Math.abs(inst.width - node.w) > 0.5 || Math.abs(inst.height - node.h) > 0.5)
        inst.resize(node.w, node.h);
      await overrideInstance(inst, node, origin);
      stats.instances = (stats.instances || 0) + 1;
      return inst;
    }
  }
  const board = penpot.createBoard();
  board.name = node.comp && ctx.makingMain ? node.comp : node.name;
  parent.appendChild(board);
  place(board, node, origin);
  styleBox(board, node);
  if (node.bgFile) {
    try {
      board.fills = [...board.fills, { fillOpacity: 1, fillImage: await imageData(node.bgFile) }];
    } catch (e) {
      log(`background ${node.bgFile}: ${e}`);
    }
  }
  board.clipContent = Boolean(node.clip);
  if (ctx.key) board.setPluginData('k', ctx.key);
  for (const [r, at, w, h] of sideRects(node)) {
    board.appendChild(r);
    place(r, at, origin, w, h);
  }
  const children = node.children || [];
  for (let i = 0; i < children.length; i++) {
    await build(children[i], board, origin, {
      ...ctx,
      makingMain: false,
      inComponent: ctx.inComponent || Boolean(node.comp && ctx.makingMain),
      key: ctx.key ? `${ctx.key}.${i}` : null,
    });
  }
  return board;
}

// ---- pages ----------------------------------------------------------------------------------------
/** Penpot puts spaces around every "/" in a name ("home (/)" becomes "home ( / )"): compare without them. */
const norm = (name) =>
  String(name)
    .replace(/\s*\/\s*/g, '/')
    .trim();
function findPage(name) {
  return penpot.currentFile.pages.find((p) => norm(p.name) === norm(name)) || null;
}
async function openPageNamed(name) {
  let page = findPage(name);
  if (!page) {
    page = penpot.createPage();
    page.name = name;
  }
  if (penpot.currentPage.id !== page.id) {
    penpot.openPage(page);
    for (let i = 0; i < 40 && penpot.currentPage.id !== page.id; i++) await sleep(250);
    await sleep(500);
  }
  return page;
}
/** The top-level boards of the open page (a copy: removing a board must not skip the next one). */
function topBoards() {
  const page = penpot.currentPage;
  const root = page ? page.root : penpot.root;
  return root ? [...(root.children || [])] : [];
}

// ---- commands -------------------------------------------------------------------------------------
/** Gives each image node of a captured tree the file its photo was saved to. */
function attachImages(tree) {
  const files = new Map((tree.images || []).map((i) => [i.id, i.file]));
  const walk = (list) =>
    list.forEach((n) => {
      if (n.t === 'img') n.file = files.get(n.img);
      if (n.bgImg !== undefined) n.bgFile = files.get(n.bgImg);
      if (n.children) walk(n.children);
    });
  walk(tree.children);
  return tree;
}

let index = null;
async function loadIndex() {
  index = await ask('json', 'out/index.json');
  return index;
}
const BP_ORDER = ['desktop', 'phone'];
function screensOf(section) {
  const list = Object.entries(index.screens)
    .map(([id, s]) => ({ id, ...s }))
    .filter((s) => !section || s.section === section);
  const order = index.order || [];
  return list.sort(
    (a, b) =>
      order.indexOf(a.slug) - order.indexOf(b.slug) || BP_ORDER.indexOf(a.bp) - BP_ORDER.indexOf(b.bp),
  );
}

const commands = {
  async sections() {
    await loadIndex();
    const sections = [...new Set(screensOf().map((s) => s.section))];
    penpot.ui.sendMessage({ type: 'sections', sections, count: Object.keys(index.screens).length });
  },

  /** Colours, text-style samples and the components' mains, on the page "00 Library". */
  async library() {
    await loadIndex();
    await openPageNamed('00 Library');
    await ensureColors(index.tokens);
    for (const b of topBoards())
      if (b.name === 'Colours' || b.name === 'Components' || b.name === 'Text styles') b.remove();

    // A sheet of swatches.
    const sw = penpot.createBoard();
    sw.name = 'Colours';
    sw.x = 0;
    sw.y = 0;
    const colors = [...penpot.library.local.colors].sort((a, b) => {
      const ra = CORE.indexOf(a.name) === -1 ? 100 : CORE.indexOf(a.name);
      const rb = CORE.indexOf(b.name) === -1 ? 100 : CORE.indexOf(b.name);
      return ra - rb || a.name.localeCompare(b.name);
    });
    const cols = 8;
    sw.resize(cols * 170 + 40, Math.ceil(colors.length / cols) * 170 + 40);
    sw.fills = [{ fillColor: '#ffffff', fillOpacity: 1 }];
    colors.forEach((c, i) => {
      const x = 20 + (i % cols) * 170;
      const y = 20 + Math.floor(i / cols) * 170;
      const r = penpot.createRectangle();
      r.name = c.name;
      sw.appendChild(r);
      r.x = sw.x + x;
      r.y = sw.y + y;
      r.resize(150, 100);
      r.borderRadius = 14;
      r.fills = [c.asFill()];
      r.strokes = [{ strokeColor: '#0a0b0e', strokeOpacity: 0.15, strokeWidth: 1, strokeAlignment: 'inner' }];
      const t = penpot.createText(
        `${c.name}\n${c.color}${c.opacity < 1 ? ` · ${Math.round(c.opacity * 100)}%` : ''}`,
      );
      sw.appendChild(t);
      t.name = `${c.name} label`;
      applyRun(t, { font: 'Onest', size: 12, weight: '400', lh: 1.3, ls: 0, c: '#0a0b0e', o: 1 });
      t.x = sw.x + x;
      t.y = sw.y + y + 108;
    });

    // Components: the first of each kind found in the screens.
    const mains = new Map();
    for (const s of screensOf()) {
      const tree = attachImages(await ask('json', `out/screens/${s.id}.json`));
      const visit = (list) => {
        for (const n of list) {
          if (n.t === 'box' && n.comp) {
            const sig = signature(n);
            if (!mains.has(sig)) mains.set(sig, n);
            continue;
          }
          if (n.children) visit(n.children);
        }
      };
      visit(tree.children);
    }
    componentIndex();
    const existing = compBySig;
    // Mains made before stay (instances point at them): refresh their texts and photos from the capture.
    for (const [sig, n] of mains) {
      const comp = existing.get(sig);
      if (!comp) continue;
      const main = comp.mainInstance();
      await overrideInstance(main, n, { x: main.x - n.x, y: main.y - n.y });
    }
    let holder = topBoards().find((b) => b.name === 'Components');
    if (holder && !existing.size) {
      // Mains without a signature cannot be matched to the screens: start the components over.
      log(`library: removing ${(holder.children || []).length} unmatched mains`);
      holder.remove();
      holder = null;
    }
    const startY = holder ? holder.height : 0;
    if (!holder) {
      holder = penpot.createBoard();
      holder.name = 'Components';
      holder.fills = [{ fillColor: '#f4f1e6', fillOpacity: 1 }];
      holder.x = 0;
      holder.y = sw.height + 120;
    }
    // Group by name and lay them out in rows.
    const byName = new Map();
    for (const [sig, n] of mains) {
      if (existing.has(sig)) continue;
      const list = byName.get(n.comp) || [];
      list.push([sig, n]);
      byName.set(n.comp, list);
    }
    let y = startY + 40;
    let width = holder.width || 600;
    const placed = [];
    stats = {};
    for (const [name, list] of [...byName].sort((a, b) => a[0].localeCompare(b[0]))) {
      let x = 40;
      let rowH = 0;
      for (let i = 0; i < list.length; i++) {
        const [sig, n] = list[i];
        const origin = { x: holder.x + x - n.x, y: holder.y + y - n.y };
        const board = await build({ ...n }, holder, origin, {
          bp: n.comp.includes('phone') ? 'phone' : 'desktop',
          makingMain: true,
          key: '0',
        });
        const comp = penpot.library.local.createComponent([board]);
        // createComponent makes the main from a copy: the signature goes on the main itself.
        comp.mainInstance().setPluginData('sig', sig);
        const parts = name.split(' / ');
        comp.name = list.length > 1 ? `${parts[parts.length - 1]} ${i + 1}` : parts[parts.length - 1];
        comp.path = parts.slice(0, -1).join(' / ');
        placed.push(comp.name);
        x += n.w + 40;
        rowH = Math.max(rowH, n.h);
        if (x > 3200) {
          width = Math.max(width, x);
          x = 40;
          y += rowH + 60;
          rowH = 0;
        }
      }
      width = Math.max(width, x);
      y += rowH + 80;
    }
    holder.resize(Math.max(width, 600), Math.max(y, startY, 200));
    compBySig = null;
    log(`library: ${penpot.library.local.colors.length} colours, ${placed.length} new components`);
  },

  /** Every screen of one section, on its own page: a row per route, desktop then phone. */
  async section(name) {
    await loadIndex();
    await openPageNamed(name);
    const list = screensOf(name);
    const routes = [...new Set(list.map((s) => s.route))];
    let y = 0;
    for (const route of routes) {
      let x = 0;
      let rowH = 0;
      for (const bp of BP_ORDER) {
        const s = list.find((l) => l.route === route && l.bp === bp);
        if (!s) continue;
        await commands.screen(s.id, { x, y });
        x += (bp === 'desktop' ? 1440 : 390) + 200;
        rowH = Math.max(rowH, s.height);
      }
      y += rowH + 300;
    }
  },

  /** One screen, as a board named "<route> / <breakpoint>" (replacing one of that name). */
  async screen(id, at) {
    if (!index) await loadIndex();
    const s = index.screens[id];
    if (!at) await openPageNamed(s.section);
    const tree = attachImages(await ask('json', `out/screens/${id}.json`));
    const name = `${s.route} / ${s.bp}`;
    let pos = at;
    let replaced = 0;
    for (const b of topBoards()) {
      if (norm(b.name) === norm(name)) {
        pos = pos || { x: b.x, y: b.y };
        b.remove();
        replaced++;
      }
    }
    if (replaced) log(`${name}: replaced ${replaced} old board(s)`);
    pos = pos || { x: 0, y: 0 };
    const board = penpot.createBoard();
    board.name = name;
    board.x = pos.x;
    board.y = pos.y;
    board.resize(tree.width, tree.height);
    board.fills = [fillOf(tree.background)];
    board.clipContent = true;
    stats = {};
    const t0 = Date.now();
    for (const child of tree.children) {
      await build(child, board, { x: pos.x, y: pos.y }, { bp: s.bp, useComponents: true, key: null });
    }
    log(`${name}: ${JSON.stringify(stats)} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  },

  /** Exports boards of the current page whose name contains the text, as PNG, to the local server. */
  async export(filter) {
    for (const b of topBoards()) {
      if (filter && norm(b.name) !== norm(filter)) continue;
      const bytes = await b.export({ type: 'png', scale: 1 });
      const name = `${b.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}.png`;
      penpot.ui.sendMessage({ type: 'save', name, bytes });
      log(`exported ${b.name}`);
    }
  },

  /** Lists every page with its boards, and which captured screens are missing. */
  async inventory() {
    await loadIndex();
    const have = new Set();
    for (const page of penpot.currentFile.pages) {
      const boards = (page.root.children || []).map((b) => norm(b.name));
      boards.forEach((b) => have.add(b));
      log(`${page.name}: ${boards.length} boards`);
    }
    const missing = screensOf().filter((s) => !have.has(norm(`${s.route} / ${s.bp}`)));
    log(`missing ${missing.length}: ${missing.map((s) => s.id).join(', ')}`);
    log(
      `components: ${penpot.library.local.components.length}, typographies: ${penpot.library.local.typographies.length}, colours: ${penpot.library.local.colors.length}`,
    );
  },

  /** Builds the screens of a section that are not on its page yet (to resume after a stop). */
  async resume(name) {
    await loadIndex();
    await openPageNamed(name);
    const have = new Set(topBoards().map((b) => norm(b.name)));
    const list = screensOf(name);
    const routes = [...new Set(list.map((s) => s.route))];
    let y = 0;
    for (const route of routes) {
      let x = 0;
      let rowH = 0;
      for (const bp of BP_ORDER) {
        const s = list.find((l) => l.route === route && l.bp === bp);
        if (!s) continue;
        if (!have.has(norm(`${s.route} / ${s.bp}`))) {
          await commands.screen(s.id, { x, y });
          // Let Penpot save before the next screen: one big burst of changes once stopped its autosave.
          await sleep(4000);
        }
        x += (bp === 'desktop' ? 1440 : 390) + 200;
        rowH = Math.max(rowH, s.height);
      }
      y += rowH + 300;
    }
  },

  /** Builds the first page that still misses screens (one page per click: reload and check in between). */
  async resumeNext() {
    await loadIndex();
    const have = new Set();
    for (const page of penpot.currentFile.pages)
      for (const b of page.root.children || []) have.add(`${norm(page.name)}|${norm(b.name)}`);
    for (const section of [...new Set(screensOf().map((s) => s.section))]) {
      const missing = screensOf(section).filter(
        (s) => !have.has(`${norm(section)}|${norm(`${s.route} / ${s.bp}`)}`),
      );
      if (!missing.length) continue;
      log(`next page: ${section} (${missing.length} boards missing)`);
      await commands.resume(section);
      log(`page built: ${section}`);
      return;
    }
    log('every page is built');
  },

  /**
   * Rebuilds the first page whose boards use no component instance yet (after the library changed).
   * One page per click: reload and check in between.
   */
  async rebuildNext() {
    await loadIndex();
    const lib = findPage('00 Library');
    for (const b of lib ? lib.root.children || [] : [])
      if (b.name !== 'Colours' && b.name !== 'Components') {
        log(`00 Library: removing stray board ${b.name}`);
        b.remove();
      }
    for (const section of [...new Set(screensOf().map((s) => s.section))]) {
      const page = findPage(section);
      const boards = page ? page.root.children || [] : [];
      const linked = boards.some((b) => (b.children || []).some((c) => c.isComponentInstance()));
      if (boards.length && linked) continue;
      log(`rebuilding page: ${section}`);
      await commands.section(section);
      log(`page rebuilt: ${section}`);
      return;
    }
    log('every page uses the library components');
  },

  /** Counts duplicate text styles and removes boards that sit on the wrong page. */
  async tidy() {
    await loadIndex();
    const seen = new Set();
    let dup = 0;
    for (const t of [...penpot.library.local.typographies]) {
      const k = norm(`${t.path}/${t.name}`);
      if (seen.has(k)) dup++;
      else seen.add(k);
    }
    // The plugin API cannot delete a text style: duplicates (from before names were compared without
    // Penpot's spaces around "/") are only counted here.
    log(`text styles: ${seen.size} distinct, ${dup} duplicates`);
    for (const section of [...new Set(screensOf().map((s) => s.section))]) {
      const page = findPage(section);
      if (!page) continue;
      const want = new Set(screensOf(section).map((s) => norm(`${s.route} / ${s.bp}`)));
      if ((page.root.children || []).every((b) => want.has(norm(b.name)))) continue;
      // Changes to a page that is not open are not saved: open it first.
      await openPageNamed(section);
      for (const b of topBoards())
        if (!want.has(norm(b.name))) {
          log(`${section}: removing stray board ${b.name}`);
          b.remove();
        }
    }
  },

  /** Exports the boards of the five key screens (for the side-by-side check) to the local server. */
  async exportKey() {
    const KEY = ['home (/)', 'c', 'listings/[id]', 'listings/new', 'bookings/[id]'];
    for (const page of penpot.currentFile.pages) {
      const boards = (page.root.children || []).filter((b) =>
        KEY.some((k) => ['desktop', 'phone'].some((bp) => norm(b.name) === norm(`${k} / ${bp}`))),
      );
      if (!boards.length) continue;
      await openPageNamed(page.name);
      for (const b of boards) await commands.export(b.name);
    }
  },
};
