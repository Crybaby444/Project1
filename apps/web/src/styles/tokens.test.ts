import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(__dirname, 'tokens.css'), 'utf8');

/** The declarations inside the first block whose selector list starts with `selector`. */
function block(selector: string): string {
  const at = css.indexOf(selector);
  expect(at, `no block for ${selector}`).toBeGreaterThan(-1);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
}

describe('v16 palette', () => {
  it('light theme is cream paper with night ink', () => {
    const light = block(":root,\n[data-theme='light']");
    expect(light).toMatch(/--canvas:\s*#f4f1e6/i);
    expect(light).toMatch(/--ink:\s*#0a0b0e/i);
  });

  it('dark theme turns it round: night paper, cream ink', () => {
    const dark = block("[data-theme='dark']");
    expect(dark).toMatch(/--canvas:\s*#0a0b0e/i);
    expect(dark).toMatch(/--ink:\s*#f4f1e6/i);
  });

  it('in the dark a night block stays dark: a lifted night with cream type, never a light block (owner, 2026-11-29)', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    for (const dark of [block("[data-theme='dark']"), block(':root:not([data-theme])')]) {
      const night = dark.match(/--night:\s*(#[0-9a-f]{6})/i)![1]!;
      expect(lum(night)).toBeLessThan(0.02);
      expect(night.toLowerCase()).not.toBe('#0a0b0e'); // lifted off the page, so the block still reads
      expect(dark).toMatch(/--paper:\s*#f4f1e6/i);
      // Inside it the blue is the night's: ice, as on the dark page.
      expect(dark).toMatch(/--accent-inverse:\s*var\(--blue-ice\)/);
    }
  });

  it('a card that turns over under the pointer turns ink on cream, and stays dark in the dark theme', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const turn = (src: string) => src.match(/--turn-bg:\s*(#[0-9a-f]{6})/i)?.[1] ?? '#ffffff';
    expect(turn(block(":root,\n[data-theme='light']")).toLowerCase()).toBe('#0a0b0e');
    for (const dark of [block("[data-theme='dark']"), block(':root:not([data-theme])')])
      expect(lum(turn(dark))).toBeLessThan(0.03);
  });

  it('the dim night line keeps 3:1 on the night in both themes (axe, large text)', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    const pick = (src: string, name: string) =>
      src.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1] ?? '';
    const dark = block("[data-theme='dark']");
    expect(ratio(pick(css, 'night-dim'), pick(css, 'night'))).toBeGreaterThanOrEqual(3);
    expect(ratio(pick(dark, 'night-dim'), pick(dark, 'night'))).toBeGreaterThanOrEqual(3);
  });

  it('keeps the home in the light palette whatever the theme (owner, 2026-11-14)', () => {
    expect(css).toMatch(/\[data-theme='dark'\]:not\(:has\(\[data-home-root\]\)\)\s*\{/);
    expect(css).toMatch(/:root:not\(\[data-theme\]\):not\(:has\(\[data-home-root\]\)\)/);
  });

  it('has a third colour, the blue: deep on cream, ice on night, readable in both themes (owner, 2026-11-28)', () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    const deep = css.match(/--blue-deep:\s*(#[0-9a-f]{6})/i)![1]!;
    const ice = css.match(/--blue-ice:\s*(#[0-9a-f]{6})/i)![1]!;
    // Text and lines in the blue keep AA on the paper they sit on, and the words on a blue fill do too.
    expect(ratio(deep, '#f4f1e6')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(deep, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(ratio(ice, '#0a0b0e')).toBeGreaterThanOrEqual(4.5);
    expect(block(":root,\n[data-theme='light']")).toMatch(/--accent:\s*var\(--blue-deep\)/);
    expect(block("[data-theme='dark']")).toMatch(/--accent:\s*var\(--blue-ice\)/);
  });

  it('has no yellow and none of the old sticker colours', () => {
    expect(css).not.toMatch(/#ffd731|#55db9c|#4da2ff|#5c4ade|#e9ccff/i);
  });
});
