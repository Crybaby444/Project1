/* global document, window, getComputedStyle, Node, XMLSerializer, SVGElement */
/**
 * Runs inside a page of the web app (page.evaluate). Walks the rendered DOM and returns a layer tree that
 * the Penpot plugin (plugin/plugin.js) turns into boards, text and vectors:
 *
 *   box  — an element with something to draw (fill, border, shadow, clipping) or a landmark; a Penpot board
 *   text — a block of text with its style runs; a Penpot text (editable)
 *   svg  — an inline icon, its markup with currentColor resolved; a Penpot vector group
 *   img  — a photo, a canvas, a map: a rectangle with an image fill (captured separately, see capture.mjs)
 *
 * Coordinates are CSS pixels from the top left of the page at scroll 0. Elements fixed to the bottom of
 * the screen (the phone's tab bar) are moved to the bottom of the full page.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by capture.mjs through new Function
function extractPage(options) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const signedIn = Boolean(options && options.signedIn);
  const bp = options && options.bp;

  // ---- colours -----------------------------------------------------------------------------------
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const colorCache = new Map();
  /** Any CSS colour → { c: '#rrggbb', o: 0..1 } (null when fully transparent). */
  function color(css) {
    if (!css || css === 'transparent' || css === 'none') return null;
    if (colorCache.has(css)) return colorCache.get(css);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    const out = a === 0 ? null : { c: hex, o: Math.round((a / 255) * 100) / 100 };
    colorCache.set(css, out);
    return out;
  }

  // ---- tokens: the light palette as the app computes it -------------------------------------------
  const tokenNames = (options && options.tokenNames) || [];
  const rootStyle = getComputedStyle(document.documentElement);
  const tokens = [];
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  for (const name of tokenNames) {
    const raw = rootStyle.getPropertyValue(`--${name}`).trim();
    if (!raw) continue;
    probe.style.color = '';
    probe.style.color = `var(--${name})`;
    const resolved = getComputedStyle(probe).color;
    if (!probe.style.color) continue;
    const c = color(resolved);
    if (c) tokens.push({ name, ...c });
  }
  probe.remove();

  // ---- helpers ------------------------------------------------------------------------------------
  const px = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };
  const round = (n) => Math.round(n * 100) / 100;
  const SKIP = new Set([
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'TEMPLATE',
    'LINK',
    'META',
    'HEAD',
    'NEXTJS-PORTAL',
    'BR',
    'OPTION',
  ]);
  const INLINE_TEXT = new Set([
    'SPAN',
    'STRONG',
    'EM',
    'B',
    'I',
    'A',
    'SMALL',
    'KBD',
    'ABBR',
    'TIME',
    'MARK',
    'SUB',
    'SUP',
    'CODE',
    'U',
    'S',
    'Q',
    'CITE',
    'LABEL',
    'BDI',
  ]);
  const LANDMARK = new Set([
    'HEADER',
    'FOOTER',
    'NAV',
    'MAIN',
    'SECTION',
    'ARTICLE',
    'ASIDE',
    'FORM',
    'DIALOG',
  ]);

  function rectOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  }

  function srOnly(el, cs, r) {
    if (cs.position === 'absolute' && r.w <= 1 && r.h <= 1) return true;
    if (cs.clip && cs.clip.startsWith('rect(0')) return true;
    if (cs.clipPath === 'inset(50%)') return true;
    return false;
  }

  function radii(cs, r) {
    const lim = Math.min(r.w, r.h) / 2;
    const one = (v) => {
      const s = String(v).split(' ')[0];
      const n = s.endsWith('%') ? (px(s) / 100) * Math.min(r.w, r.h) : px(s);
      return round(Math.min(n, lim));
    };
    return [
      one(cs.borderTopLeftRadius),
      one(cs.borderTopRightRadius),
      one(cs.borderBottomRightRadius),
      one(cs.borderBottomLeftRadius),
    ];
  }

  function splitTop(s) {
    const out = [];
    let depth = 0;
    let cur = '';
    for (const ch of s) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function shadows(cs) {
    if (!cs.boxShadow || cs.boxShadow === 'none') return [];
    return splitTop(cs.boxShadow)
      .map((part) => {
        const colorMatch = part.match(
          /(rgba?\([^)]*\)|color\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|#[0-9a-f]+)/i,
        );
        const c = colorMatch ? color(colorMatch[1]) : null;
        const rest = (colorMatch ? part.replace(colorMatch[1], '') : part).trim();
        const inset = /\binset\b/.test(rest);
        const nums = rest.replace('inset', '').trim().split(/\s+/).filter(Boolean).map(px);
        if (!c) return null;
        return {
          inset,
          x: nums[0] || 0,
          y: nums[1] || 0,
          blur: nums[2] || 0,
          spread: nums[3] || 0,
          c: c.c,
          o: c.o,
        };
      })
      .filter(Boolean);
  }

  function borders(cs) {
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => {
      const w = cs[`border${s}Style`] === 'none' ? 0 : px(cs[`border${s}Width`]);
      const c = w ? color(cs[`border${s}Color`]) : null;
      return w && c ? { side: s.toLowerCase(), w, ...c } : null;
    });
    const present = sides.filter(Boolean);
    if (!present.length) return { stroke: null, sides: [] };
    const same =
      present.length === 4 &&
      present.every((s) => s.w === present[0].w && s.c === present[0].c && s.o === present[0].o);
    if (same) return { stroke: { w: present[0].w, c: present[0].c, o: present[0].o }, sides: [] };
    return { stroke: null, sides: present };
  }

  function bgImageUrl(cs) {
    const m = cs.backgroundImage && cs.backgroundImage.match(/url\("?([^")]+)"?\)/);
    return m ? m[1] : null;
  }

  function fontFamily(cs) {
    const f = cs.fontFamily.toLowerCase();
    if (f.includes('sofia')) return 'Sofia Sans Extra Condensed';
    if (f.includes('onest')) return 'Onest';
    if (f.includes('mono')) return 'Source Code Pro';
    return 'Onest';
  }

  function runStyle(cs) {
    const size = px(cs.fontSize);
    const lh = cs.lineHeight === 'normal' ? 1.2 : round(px(cs.lineHeight) / size);
    const c = color(cs.color) || { c: '#000000', o: 0 };
    return {
      font: fontFamily(cs),
      size,
      weight: String(cs.fontWeight),
      italic: cs.fontStyle === 'italic',
      c: c.c,
      o: c.o,
      ls: cs.letterSpacing === 'normal' ? 0 : round(px(cs.letterSpacing)),
      lh,
      transform: cs.textTransform === 'none' ? null : cs.textTransform,
      deco:
        cs.textDecorationLine && cs.textDecorationLine !== 'none'
          ? cs.textDecorationLine.split(' ')[0]
          : null,
    };
  }

  const TYPE_ROLES = ['type-hero', 'type-title', 'type-section', 'type-block', 'type-label', 'type-caption'];
  function typeRole(el) {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      for (const role of TYPE_ROLES) if (e.classList && e.classList.contains(role)) return role;
      if (e.tagName && !INLINE_TEXT.has(e.tagName) && e !== el) break;
    }
    return null;
  }

  function collapse(s, ws) {
    if (ws && ws.startsWith('pre')) return s;
    return s.replace(/[\t\n\r ]+/g, ' ');
  }

  /** Whether an element holds only text (directly or in plain inline elements without a box of their own). */
  function onlyText(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) continue;
      if (n.nodeType !== Node.ELEMENT_NODE) continue;
      if (n.tagName === 'BR') continue;
      if (!INLINE_TEXT.has(n.tagName)) return false;
      const cs = getComputedStyle(n);
      if (cs.display === 'none') continue;
      if (!cs.display.startsWith('inline') || cs.display === 'inline-flex' || cs.display === 'inline-grid')
        return false;
      if (color(cs.backgroundColor) || borders(cs).stroke || borders(cs).sides.length) return false;
      if (!onlyText(n)) return false;
    }
    return true;
  }

  /** The text runs of an element: consecutive pieces with their own style. */
  function runsOf(el) {
    const runs = [];
    const visit = (node) => {
      for (const n of node.childNodes) {
        if (n.nodeType === Node.TEXT_NODE) {
          const parent = n.parentElement;
          const cs = getComputedStyle(parent);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const s = collapse(n.textContent || '', cs.whiteSpace);
          if (!s) continue;
          const style = runStyle(cs);
          const last = runs[runs.length - 1];
          if (last && JSON.stringify(last.style) === JSON.stringify(style)) last.s += s;
          else runs.push({ s, style });
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          if (n.tagName === 'BR') {
            if (runs.length) runs[runs.length - 1].s += '\n';
            continue;
          }
          const cs = getComputedStyle(n);
          if (cs.display === 'none') continue;
          if (srOnly(n, cs, rectOf(n))) continue;
          visit(n);
        }
      }
    };
    visit(el);
    // Trim the whole text and collapse double spaces across run borders.
    let prevSpace = true;
    for (const run of runs) {
      let out = '';
      for (const ch of run.s) {
        if (ch === ' ' && prevSpace) continue;
        out += ch;
        prevSpace = ch === ' ' || ch === '\n';
      }
      run.s = out;
    }
    while (runs.length && /^\s*$/.test(runs[runs.length - 1].s)) runs.pop();
    if (runs.length) runs[runs.length - 1].s = runs[runs.length - 1].s.replace(/\s+$/, '');
    return runs.filter((r) => r.s.length);
  }

  function textRects(target) {
    const range = document.createRange();
    if (target.nodeType === Node.TEXT_NODE) range.selectNode(target);
    else range.selectNodeContents(target);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    if (!rects.length) return null;
    const x1 = Math.min(...rects.map((r) => r.left));
    const y1 = Math.min(...rects.map((r) => r.top));
    const x2 = Math.max(...rects.map((r) => r.right));
    const y2 = Math.max(...rects.map((r) => r.bottom));
    const tops = new Set(rects.map((r) => Math.round(r.top / 4)));
    return {
      firstH: rects[0].height,
      x: x1 + window.scrollX,
      y: y1 + window.scrollY,
      w: x2 - x1,
      h: y2 - y1,
      lines: tops.size,
    };
  }

  function textNode(el, runs, rectSource) {
    const cs = getComputedStyle(el);
    const tr = textRects(rectSource);
    if (!tr) return null;
    const text = runs.map((r) => r.s).join('');
    if (!text.trim()) return null;
    let align = cs.textAlign;
    if (align === 'start' || align === '-webkit-left') align = 'left';
    if (align === 'end' || align === '-webkit-right') align = 'right';
    if (align === '-webkit-center') align = 'center';
    // A flex/grid container centres its text by other means: read it from where the text sits.
    const own = rectOf(el);
    const padL = px(cs.paddingLeft) + px(cs.borderLeftWidth);
    const padR = px(cs.paddingRight) + px(cs.borderRightWidth);
    const box = { x: own.x + padL, w: own.w - padL - padR };
    const multi = tr.lines > 1 || text.includes('\n');
    const clamped = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    const ellipsis = cs.textOverflow === 'ellipsis';
    let x = tr.x;
    let w = tr.w;
    if (multi && box.w > tr.w) {
      x = box.x;
      w = box.w;
    }
    // A range's box is the font's content area; Penpot lays a line out on its line-height box. Move the
    // text so the two boxes share their centre.
    const big = runs.reduce((a, r) => (r.style.size > a.size ? r.style : a), runs[0].style);
    const lineBox = big.size * big.lh;
    const y = tr.y + (tr.firstH - lineBox) / 2;
    const kind = /^H[1-6]$/.test(el.tagName)
      ? el.tagName === 'H1'
        ? 'Title'
        : 'Heading'
      : el.tagName === 'LABEL'
        ? 'Label'
        : el.tagName === 'A' || el.tagName === 'BUTTON'
          ? 'Label'
          : 'Text';
    return {
      t: 'text',
      name: `${kind}: ${text.replace(/\s+/g, ' ').trim().slice(0, 40)}`,
      x: round(x),
      y: round(y),
      w: round(w),
      h: round(Math.max(lineBox, tr.h - (tr.firstH - lineBox))),
      align,
      multi,
      clip: Boolean(clamped || ellipsis),
      role: typeRole(el),
      runs: runs.map((r) => ({ s: r.s, ...r.style })),
    };
  }

  function svgNode(el, r, cs) {
    const clone = el.cloneNode(true);
    const c = color(cs.color);
    const hex = c ? c.c : '#0a0b0e';
    // Resolve currentColor and the computed fill/stroke of every part.
    const srcParts = [el, ...el.querySelectorAll('*')];
    const dstParts = [clone, ...clone.querySelectorAll('*')];
    srcParts.forEach((src, i) => {
      const dst = dstParts[i];
      if (!dst || !dst.setAttribute) return;
      const pcs = getComputedStyle(src);
      if (src.tagName.toLowerCase() === 'svg' && i > 0) return;
      const fill = color(pcs.fill);
      const stroke = pcs.stroke && pcs.stroke !== 'none' ? color(pcs.stroke) : null;
      if (pcs.fill === 'none') dst.setAttribute('fill', 'none');
      else if (fill) {
        dst.setAttribute('fill', fill.c);
        if (fill.o < 1) dst.setAttribute('fill-opacity', String(fill.o));
      }
      if (stroke) {
        dst.setAttribute('stroke', stroke.c);
        if (stroke.o < 1) dst.setAttribute('stroke-opacity', String(stroke.o));
        dst.setAttribute('stroke-width', pcs.strokeWidth);
        if (pcs.strokeLinecap) dst.setAttribute('stroke-linecap', pcs.strokeLinecap);
        if (pcs.strokeLinejoin) dst.setAttribute('stroke-linejoin', pcs.strokeLinejoin);
      }
      if (pcs.opacity !== '1') dst.setAttribute('opacity', pcs.opacity);
      dst.removeAttribute('class');
      dst.removeAttribute('style');
    });
    clone.setAttribute('width', String(round(r.w)));
    clone.setAttribute('height', String(round(r.h)));
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    let markup = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, hex);
    if (markup.length > 60000) return null;
    const label = el.getAttribute('aria-label') || (el.closest('[aria-label]') || {}).ariaLabel || 'icon';
    return {
      t: 'svg',
      name: `icon: ${String(label).slice(0, 30)}`,
      x: round(r.x),
      y: round(r.y),
      w: round(r.w),
      h: round(r.h),
      markup,
    };
  }

  // ---- images: tagged here, captured by capture.mjs -----------------------------------------------
  const images = [];
  function imgNode(el, r, cs, kind) {
    const id = images.length;
    el.setAttribute('data-pp-img', String(id));
    images.push({ id, x: r.x, y: r.y, w: r.w, h: r.h });
    const alt = el.getAttribute('alt') || el.getAttribute('aria-label') || kind;
    return {
      t: 'img',
      img: id,
      name: `${kind}: ${String(alt).slice(0, 30)}`,
      x: round(r.x),
      y: round(r.y),
      w: round(r.w),
      h: round(r.h),
      radius: radii(cs, r),
      opacity: px(cs.opacity) < 1 ? px(cs.opacity) : 1,
    };
  }

  // ---- components ---------------------------------------------------------------------------------
  function componentOf(el) {
    const cls = typeof el.className === 'string' ? el.className : '';
    if (el.hasAttribute('data-header-capsule'))
      return `Header / ${bp} / ${signedIn ? 'signed in' : 'visitor'}`;
    if (el.hasAttribute('data-site-footer')) return `Footer / ${bp}`;
    if (el.hasAttribute('data-tab-bar')) return 'Tab bar / phone';
    if (cls.includes('group/card') && el.querySelector('article')) return `Card / listing / ${bp}`;
    if (
      (el.tagName === 'A' || el.tagName === 'BUTTON') &&
      cls.includes('rounded-pill') &&
      cls.includes('uppercase') &&
      cls.includes('inline-flex')
    ) {
      const variant = cls.includes('bg-cta') ? 'primary' : 'ghost';
      const size = cls.includes('min-h-12') ? 'lg' : 'md';
      return `Button / ${variant} / ${size}`;
    }
    // Server components have no React fiber in the page: the shared ones are told by their markup.
    if (el.tagName === 'NAV' && el.querySelector(':scope > ol [aria-current="page"]')) return 'Breadcrumbs';
    if (el.hasAttribute('data-empty-state')) return `Empty state / ${bp}`;
    if (cls.includes('rounded-pill') && cls.includes('inline-flex') && cls.includes('border')) {
      if (cls.includes('min-h-7') && cls.includes('whitespace-nowrap')) return 'Status badge';
      if (cls.includes('min-h-10') && cls.includes('font-bold') && !cls.includes('uppercase')) return 'Chip';
    }
    const letters = (el.textContent || '').trim();
    if (
      cls.includes('rounded-full') &&
      /^[A-ZĀ-Ž]{1,2}$/u.test(letters) &&
      el.children.length <= 1 &&
      Math.abs(el.getBoundingClientRect().width - el.getBoundingClientRect().height) < 2
    )
      return 'Avatar';
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
      const type = el.tagName === 'INPUT' ? el.type : el.tagName.toLowerCase();
      if (['checkbox', 'radio', 'range', 'file', 'hidden'].includes(type)) return null;
      return `Input / ${el.tagName === 'INPUT' ? 'text' : el.tagName.toLowerCase()}`;
    }
    return null;
  }

  // ---- names --------------------------------------------------------------------------------------
  // In a development build React keeps each element's fiber on it: the components whose root is this
  // element give the layer its name ("ListingCard" → "Listing card"), as the app's own code calls it.
  const GENERIC = new Set([
    'Link',
    'TransitionLink',
    'LinkComponent',
    'Image',
    'Suspense',
    'Fragment',
    'ErrorBoundary',
    'Provider',
    'Consumer',
    'Context',
    'Slot',
    'Presence',
    'Portal',
    'InnerLayoutRouter',
    'OuterLayoutRouter',
    'LayoutRouter',
    'RenderFromTemplateContext',
    'ScrollAndFocusHandler',
    'InnerScrollAndFocusHandler',
    'RedirectBoundary',
    'NotFoundBoundary',
    'HTTPAccessFallbackBoundary',
    'LoadingBoundary',
    'Router',
    'HotReload',
    'AppRouter',
    'ServerRoot',
    'Root',
    'TemplateContext',
    'BaseLink',
    'Chrome',
    'ClientPageRoot',
    'ClientSegmentRoot',
    'MotionComponent',
  ]);
  function componentNames(el) {
    const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    if (!key) return [];
    const names = [];
    for (let f = el[key].return; f; f = f.return) {
      if (typeof f.type === 'string') break; // the next host element up: this element is no longer the root
      const t = f.type;
      const name =
        (t && (t.displayName || t.name)) ||
        (t && t.render && (t.render.displayName || t.render.name)) ||
        (t && t.type && (t.type.displayName || t.type.name)) ||
        '';
      if (
        name &&
        /^[A-Z][A-Za-z0-9]+$/.test(name) &&
        !GENERIC.has(name) &&
        !/(Provider|Boundary|Router|Context|Segment\w*|Template\w*|Handler|ViewNode|StateNode)$/.test(name) &&
        !name.startsWith('Segment')
      )
        names.push(name);
    }
    return names;
  }
  const words = (pascal) =>
    pascal
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/^./, (c) => c.toUpperCase())
      .replace(/ (.)/g, (m, c) => ` ${c.toLowerCase()}`);
  const short = (s) =>
    String(s || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 40);

  function nameOf(el, cs) {
    const tag = el.tagName.toLowerCase();
    const label = el.getAttribute('aria-label') || '';
    const comps = componentNames(el);
    if (comps.length) {
      // The outermost component that has this element as its root (a page section, a card…).
      const comp = words(comps[comps.length - 1]);
      const extra = label || (tag === 'a' || tag === 'button' ? el.textContent : '');
      return extra && comp.length < 18 ? `${comp}: ${short(extra)}` : comp;
    }
    const heading = () => {
      const h = el.querySelector('h1,h2,h3');
      return h ? short(h.textContent) : '';
    };
    switch (tag) {
      case 'header':
        return label ? `Header: ${short(label)}` : 'Header';
      case 'footer':
        return 'Footer';
      case 'nav':
        return label ? `Nav: ${short(label)}` : 'Nav';
      case 'main':
        return 'Main';
      case 'section':
      case 'article':
      case 'aside':
        return `${tag[0].toUpperCase()}${tag.slice(1)}${heading() || label ? `: ${heading() || short(label)}` : ''}`;
      case 'form':
        return label ? `Form: ${short(label)}` : 'Form';
      case 'dialog':
        return 'Dialog';
      case 'a':
        return `Link: ${short(label || el.textContent)}`;
      case 'button':
        return `Button: ${short(label || el.textContent)}`;
      case 'ul':
      case 'ol':
        return label ? `List: ${short(label)}` : 'List';
      case 'li':
        return 'Item';
      case 'table':
        return 'Table';
      case 'tr':
        return 'Row';
      case 'td':
      case 'th':
        return 'Cell';
      case 'label':
        return 'Field';
      case 'input':
      case 'textarea':
      case 'select':
        return `Input: ${short(el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.name)}`;
      default:
        break;
    }
    if (label) return `Block: ${short(label)}`;
    if (cs.display.includes('grid')) return 'Grid';
    if (cs.display.includes('flex')) return cs.flexDirection.startsWith('column') ? 'Stack' : 'Row';
    return 'Block';
  }

  // ---- the walk -----------------------------------------------------------------------------------
  let count = 0;
  function walk(el, out, inFixedBottom) {
    if (SKIP.has(el.tagName)) return;
    if (el.id === 'pp-hide') return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    if (cs.display === 'contents') {
      for (const child of el.children) walk(child, out, inFixedBottom);
      return;
    }
    if (px(cs.opacity) === 0) return;
    const r = rectOf(el);
    if (srOnly(el, cs, r)) return;
    if (r.x > vw + 1 || r.x + r.w < -1) return; // off the page sideways: a closed drawer
    if (r.w === 0 && r.h === 0 && cs.overflow !== 'visible') return;
    const hiddenSelf = cs.visibility === 'hidden';
    const fixedBottom =
      inFixedBottom || (cs.position === 'fixed' && r.y - window.scrollY > vh / 2 && r.y + r.h >= vh - 48);
    count++;

    const tag = el.tagName;
    if (tag === 'svg' || tag === 'SVG' || el instanceof SVGElement) {
      if (hiddenSelf || r.w < 1 || r.h < 1) return;
      const node = svgNode(el, r, cs);
      if (node) {
        node.fixedBottom = fixedBottom;
        node.abs = cs.position === 'absolute' || cs.position === 'fixed';
        out.push(node);
      }
      return;
    }
    if (tag === 'IMG' || tag === 'CANVAS' || tag === 'VIDEO' || tag === 'IFRAME' || tag === 'PICTURE') {
      if (hiddenSelf || r.w < 1 || r.h < 1) return;
      const target = tag === 'PICTURE' ? el.querySelector('img') || el : el;
      const node = imgNode(target, r, cs, tag === 'IMG' || tag === 'PICTURE' ? 'photo' : tag.toLowerCase());
      node.fixedBottom = fixedBottom;
      node.abs = cs.position === 'absolute' || cs.position === 'fixed';
      out.push(node);
      return;
    }
    if (el.classList && el.classList.contains('leaflet-container')) {
      const node = imgNode(el, r, cs, 'map');
      out.push(node);
      return;
    }

    const bg = hiddenSelf ? null : color(cs.backgroundColor);
    const bgUrl = hiddenSelf ? null : bgImageUrl(cs);
    const { stroke, sides } = hiddenSelf ? { stroke: null, sides: [] } : borders(cs);
    const sh = hiddenSelf ? [] : shadows(cs);
    const clip = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    const comp = componentOf(el);
    const visual = Boolean(bg || stroke || sides.length || sh.length || bgUrl);
    const isField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (isField && tag === 'INPUT' && el.type === 'hidden') return;
    const landmark = LANDMARK.has(tag) || tag === 'UL' || tag === 'OL' || tag === 'TABLE' || tag === 'TR';

    const children = [];
    if (isField) {
      const value = tag === 'SELECT' ? (el.selectedOptions[0] || {}).textContent || '' : el.value;
      const shown = value || el.getAttribute('placeholder') || '';
      if (shown && el.type !== 'checkbox' && el.type !== 'radio' && el.type !== 'range') {
        const pcs = value ? cs : getComputedStyle(el, '::placeholder');
        const style = runStyle(pcs);
        if (!value) style.font = fontFamily(cs);
        const padL = px(cs.paddingLeft) + px(cs.borderLeftWidth);
        const padR = px(cs.paddingRight) + px(cs.borderRightWidth);
        const lineH = Math.min(r.h, px(cs.fontSize) * (style.lh || 1.3));
        children.push({
          t: 'text',
          name: value ? 'value' : 'placeholder',
          x: round(r.x + padL),
          y: round(tag === 'TEXTAREA' ? r.y + px(cs.paddingTop) : r.y + (r.h - lineH) / 2),
          w: round(Math.max(10, r.w - padL - padR)),
          h: round(lineH),
          align: cs.textAlign === 'center' ? 'center' : 'left',
          multi: tag === 'TEXTAREA',
          clip: true,
          fixedWidth: true,
          role: null,
          runs: [{ s: shown.replace(/\s+/g, ' ').trim(), ...style }],
        });
      }
    } else if (!hiddenSelf && onlyText(el)) {
      const runs = runsOf(el);
      if (runs.length) {
        const t = textNode(el, runs, el);
        if (t) children.push(t);
      }
    } else {
      for (const n of el.childNodes) {
        if (n.nodeType === Node.TEXT_NODE) {
          if (hiddenSelf) continue;
          const s = collapse(n.textContent || '', cs.whiteSpace).trim();
          if (!s) continue;
          const t = textNode(el, [{ s, style: runStyle(cs) }], n);
          if (t) children.push(t);
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          walk(n, children, fixedBottom);
        }
      }
    }

    // Paint order: positioned elements with a z-index above their siblings go last.
    const z = cs.position !== 'static' && cs.zIndex !== 'auto' ? Number(cs.zIndex) || 0 : 0;
    const positioned = cs.position === 'fixed' || cs.position === 'sticky' ? 1 : 0;

    // The app component this element is the root of ("Status chip", "Avatar"…): repeated blocks become
    // Penpot components by this name (the plugin keeps those that appear on two or more screens).
    const names = componentNames(el);
    const rc = names.length ? words(names[names.length - 1]) : null;
    const keep =
      visual ||
      comp ||
      (rc && children.length > 0) ||
      (landmark && children.length > 1) ||
      (clip && children.length && r.w * r.h > 0);
    if (!keep) {
      for (const c of children) {
        if (z || positioned) c.z = Math.max(c.z || 0, z + positioned);
        out.push(c);
      }
      return;
    }
    const node = {
      t: 'box',
      name: nameOf(el, cs),
      x: round(r.x),
      y: round(r.y),
      w: round(r.w),
      h: round(r.h),
      fill: bg,
      stroke,
      sides,
      shadows: sh,
      radius: radii(cs, r),
      opacity: px(cs.opacity) < 1 ? px(cs.opacity) : 1,
      clip: clip && !comp,
      comp,
      rc,
      fixedBottom,
      abs: cs.position === 'absolute' || cs.position === 'fixed',
      z: z + positioned,
      children,
    };
    if (bgUrl) {
      el.setAttribute('data-pp-img', String(images.length));
      images.push({ id: images.length, x: r.x, y: r.y, w: r.w, h: r.h, bg: true });
      node.bgImg = images.length - 1;
    }
    out.push(node);
  }

  function sortZ(list) {
    list.forEach((n, i) => (n.order = i));
    list.sort((a, b) => (a.z || 0) - (b.z || 0) || a.order - b.order);
    for (const n of list) {
      delete n.order;
      if (n.children) sortZ(n.children);
    }
  }

  function shift(node, dy) {
    node.y = round(node.y + dy);
    if (node.children) node.children.forEach((c) => shift(c, dy));
  }

  const root = [];
  for (const child of document.body.children) walk(child, root, false);
  sortZ(root);

  // Bottom-fixed bars go to the bottom of the full page.
  const dy = docH - vh;
  const moveFixed = (list) => {
    for (const n of list) {
      if (n.fixedBottom) shift(n, dy);
      else if (n.children) moveFixed(n.children);
    }
  };
  if (dy > 0) moveFixed(root);
  for (const img of images) {
    const el = document.querySelector(`[data-pp-img="${img.id}"]`);
    img.fixedBottom = Boolean(el && el.closest('[data-tab-bar]'));
  }

  const bodyBg = color(getComputedStyle(document.body).backgroundColor) ||
    color(getComputedStyle(document.documentElement).backgroundColor) || { c: '#f4f1e6', o: 1 };
  return {
    width: vw,
    height: docH,
    viewportHeight: vh,
    background: bodyBg,
    title: document.title,
    tokens,
    elements: count,
    images,
    children: root,
  };
}
