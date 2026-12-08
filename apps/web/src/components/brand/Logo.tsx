'use client';

import { useRef } from 'react';
import { useEyeTracking } from '@/components/mascots/eyes';
import { MascotFigure } from '@/components/mascots/Mascot';
import { Eye, OUTLINE, Sparkle } from '@/components/mascots/parts';

/*
 * The Yoyo logo (redesign 2026-11-10, option 1 "retro emblem"): the yo-yo hero standing on the
 * YOYO wordmark, the motto on an arc above, a ribbon below. Smaller places use parts of it: the
 * header shows the hero's head and the wordmark, the browser tab the head alone (app/icon.svg).
 * Brand words stay English in every language.
 */

const MOTTO = 'RENT IT · USE IT · BRING IT BACK';
const RIBBON = 'EST. 2026 · RIGA';

/** "YOYO" in the display face: sticker-blue letters in a thick black outline. */
function WordmarkText({ x, y, size, length, anchor = 'start' }: { x: number; y: number; size: number; length: number; anchor?: 'start' | 'middle' }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily="var(--font-display-face), sans-serif"
      fontWeight={900}
      fontSize={size}
      textLength={length}
      lengthAdjust="spacingAndGlyphs"
      fill="var(--sticker-blue)"
      stroke={OUTLINE}
      strokeWidth={size * 0.17}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      YOYO
    </text>
  );
}

/** The hero's head on a 48×48 board: white rim, blue face, eyes that follow the pointer, a grin. */
function HeadArt() {
  return (
    <>
      <circle cx="24" cy="24" r="22.5" fill="#fff" stroke={OUTLINE} strokeWidth={2.2} />
      <circle cx="24" cy="24" r="15.5" fill="var(--sticker-blue)" stroke={OUTLINE} strokeWidth={2.2} />
      <Eye at={{ x: 19.4, y: 21 }} scale={0.62} side={-1} />
      <Eye at={{ x: 28.6, y: 21 }} scale={0.62} side={1} />
      <circle cx="14.6" cy="27.6" r="1.9" fill="var(--sticker-ember)" />
      <circle cx="33.4" cy="27.6" r="1.9" fill="var(--sticker-ember)" />
      <path d="M19 28.4Q24 34.6 29 28.4Q24 30.6 19 28.4Z" fill={OUTLINE} stroke={OUTLINE} strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M21.6 31.4Q24 33.2 26.4 31.4Q24 30.4 21.6 31.4Z" fill="var(--sticker-ember)" />
    </>
  );
}

/**
 * The header logo: the hero's head (it blinks, watches the pointer and hops on hover) and the
 * wordmark, which steps aside on the narrowest phones so the header still fits.
 */
export function LogoCompact({ className = '' }: { className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  useEyeTracking(root, 'logo-compact');
  return (
    <span ref={root} role="img" aria-label="Yoyo" className={`sticker-edge inline-flex items-center gap-1.5 ${className}`}>
      <span className="mascot size-9 sm:size-10">
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <g className="m-figure">
            <HeadArt />
          </g>
        </svg>
      </span>
      <svg viewBox="0 0 106 27" aria-hidden="true" focusable="false" className="hidden h-[22px] w-auto overflow-visible min-[340px]:block sm:h-[26px]">
        <WordmarkText x={3} y={24} size={28} length={98} />
      </svg>
    </span>
  );
}

/** The full emblem, for the footer and other places with room. */
export function LogoEmblem({ className = '' }: { className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  useEyeTracking(root, 'logo-emblem');
  return (
    <span ref={root} role="img" aria-label="Yoyo" className={`mascot block ${className}`}>
      <svg viewBox="0 0 360 312" aria-hidden="true" focusable="false" className="h-auto w-full overflow-visible">
        <path id="yoyo-emblem-arc" d="M70 152A110 110 0 0 1 290 152" fill="none" />
        <text fontFamily="var(--font-body-face), sans-serif" fontWeight={700} fontSize={12} letterSpacing={2.2} fill="var(--ink)">
          <textPath href="#yoyo-emblem-arc" startOffset="50%" textAnchor="middle">
            {MOTTO}
          </textPath>
        </text>
        <WordmarkText x={180} y={270} size={88} length={286} anchor="middle" />
        <Sparkle at={{ x: 62, y: 182 }} color="var(--sticker-lavender)" />
        <Sparkle at={{ x: 300, y: 176 }} scale={0.8} color="var(--sticker-sun)" late />
        <svg x={103.6} y={68} width={152.7} height={152.7} viewBox="0 0 120 120" overflow="visible">
          <MascotFigure kind="yoyo" mood="wave" />
        </svg>
        <path d="M106 282H254L247 293.5L254 305H106L113 293.5Z" fill="var(--sticker-sun)" stroke={OUTLINE} strokeWidth={2.5} strokeLinejoin="round" />
        <text x={180} y={297.5} textAnchor="middle" fontFamily="var(--font-body-face), sans-serif" fontWeight={700} fontSize={11} letterSpacing={1.8} fill={OUTLINE}>
          {RIBBON}
        </text>
      </svg>
    </span>
  );
}
