'use client';

import { useRef, useState, type AnimationEvent, type CSSProperties, type ReactNode } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { useEyeTracking } from './eyes';
import { Cheeks, Eye, Glove, Limb, Mouth, OUTLINE, Shoe, Sparkle, type EyeLook, type MascotMood, type Point } from './parts';

import type { MascotKind } from './cast';

export type { MascotKind, MascotMood } from './cast';

type Body = {
  art: ReactNode;
  eyes: [Point, Point];
  eyeScale?: number;
  mouth: Point;
  cheeks?: [Point, Point];
  cheekColor?: string;
  /** Where the arms start; they are drawn behind the body. */
  shoulders: [Point, Point];
  /** Where the legs start. */
  hips: [Point, Point];
  /** The check's tick is its smile on a good day. */
  tick?: string;
};

const LINE = { stroke: OUTLINE, strokeWidth: 2.5, strokeLinejoin: 'round' as const };

const BODIES: Record<MascotKind, Body> = {
  yoyo: {
    art: (
      <>
        <path d="M60 17V0" stroke={OUTLINE} strokeWidth={2.2} strokeLinecap="round" />
        <circle cx="60" cy="50" r="33" fill="#fff" {...LINE} />
        <circle cx="60" cy="50" r="23" fill="var(--sticker-blue)" {...LINE} />
      </>
    ),
    eyes: [{ x: 52, y: 45 }, { x: 68, y: 45 }],
    eyeScale: 0.9,
    mouth: { x: 60, y: 56 },
    cheeks: [{ x: 45, y: 57 }, { x: 75, y: 57 }],
    shoulders: [{ x: 28, y: 56 }, { x: 92, y: 56 }],
    hips: [{ x: 53, y: 81 }, { x: 67, y: 81 }],
  },
  coin: {
    art: (
      <>
        <circle cx="60" cy="50" r="33" fill="var(--sticker-sun)" {...LINE} />
        <circle cx="60" cy="50" r="25.5" fill="none" stroke={OUTLINE} strokeWidth={1.6} strokeDasharray="4 5" />
      </>
    ),
    eyes: [{ x: 51.5, y: 45 }, { x: 68.5, y: 45 }],
    eyeScale: 0.95,
    mouth: { x: 60, y: 57 },
    cheeks: [{ x: 44, y: 56 }, { x: 76, y: 56 }],
    shoulders: [{ x: 28, y: 54 }, { x: 92, y: 54 }],
    hips: [{ x: 53, y: 81 }, { x: 67, y: 81 }],
  },
  heart: {
    art: (
      <path
        d="M60 74C27 52 22.6 32.2 31.4 21.2C40.2 10.2 55.6 12.4 60 25.6C64.4 12.4 79.8 10.2 88.6 21.2C97.4 32.2 93 52 60 74Z"
        fill="var(--sticker-ember)"
        {...LINE}
      />
    ),
    eyes: [{ x: 50, y: 38 }, { x: 70, y: 38 }],
    eyeScale: 0.95,
    mouth: { x: 60, y: 50 },
    cheeks: [{ x: 40, y: 47 }, { x: 80, y: 47 }],
    cheekColor: 'var(--sticker-lavender)',
    shoulders: [{ x: 30, y: 40 }, { x: 90, y: 40 }],
    hips: [{ x: 55, y: 68 }, { x: 65, y: 68 }],
  },
  bolt: {
    art: (
      <>
        <rect x="27" y="17" width="66" height="66" rx="18" fill="var(--sticker-ember)" {...LINE} />
        <path d="M82 21L71 37h8l-3 13 13-18h-8Z" fill="#fff" stroke={OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      </>
    ),
    eyes: [{ x: 50, y: 55 }, { x: 66, y: 55 }],
    eyeScale: 0.9,
    mouth: { x: 58, y: 67 },
    cheeks: [{ x: 41, y: 66 }, { x: 75, y: 66 }],
    cheekColor: 'var(--sticker-sun)',
    shoulders: [{ x: 29, y: 58 }, { x: 91, y: 58 }],
    hips: [{ x: 52, y: 82 }, { x: 68, y: 82 }],
  },
  star: {
    art: (
      <path
        d="M60 8.8L67.8 28.4L87.4 20.6L79.6 40.2L99.2 48L79.6 55.8L87.4 75.4L67.8 67.6L60 87.2L52.2 67.6L32.6 75.4L40.4 55.8L20.8 48L40.4 40.2L32.6 20.6L52.2 28.4Z"
        fill="var(--sticker-lavender)"
        {...LINE}
      />
    ),
    eyes: [{ x: 52.5, y: 44 }, { x: 67.5, y: 44 }],
    eyeScale: 0.85,
    mouth: { x: 60, y: 55 },
    shoulders: [{ x: 40, y: 52 }, { x: 80, y: 52 }],
    hips: [{ x: 55, y: 71 }, { x: 65, y: 71 }],
  },
  key: {
    art: (
      <>
        <path d="M62 41H101V53H95V62H87V53H62Z" fill="var(--sticker-lavender)" {...LINE} />
        <circle cx="44" cy="48" r="25" fill="var(--sticker-lavender)" {...LINE} />
      </>
    ),
    eyes: [{ x: 37, y: 44 }, { x: 51, y: 44 }],
    eyeScale: 0.85,
    mouth: { x: 44, y: 56 },
    cheeks: [{ x: 29, y: 55 }, { x: 59, y: 55 }],
    shoulders: [{ x: 21, y: 52 }, { x: 66, y: 58 }],
    hips: [{ x: 38, y: 71 }, { x: 50, y: 71 }],
  },
  tag: {
    art: (
      <>
        <path d="M20 56L56 20H96V60L60 96Z" fill="var(--sticker-sun)" {...LINE} />
        <circle cx="84" cy="32" r="6" fill="#fff" {...LINE} />
      </>
    ),
    eyes: [{ x: 49, y: 54 }, { x: 65, y: 54 }],
    eyeScale: 0.9,
    mouth: { x: 57, y: 66 },
    cheeks: [{ x: 41, y: 65 }, { x: 73, y: 65 }],
    shoulders: [{ x: 26, y: 52 }, { x: 94, y: 58 }],
    hips: [{ x: 55, y: 88 }, { x: 65, y: 88 }],
  },
  check: {
    art: <circle cx="60" cy="50" r="33" fill="var(--sticker-mint)" {...LINE} />,
    eyes: [{ x: 51, y: 41 }, { x: 69, y: 41 }],
    eyeScale: 0.9,
    mouth: { x: 60, y: 57 },
    cheeks: [{ x: 41, y: 54 }, { x: 79, y: 54 }],
    shoulders: [{ x: 28, y: 54 }, { x: 92, y: 54 }],
    hips: [{ x: 53, y: 81 }, { x: 67, y: 81 }],
    tick: 'M48 59l6 6 14-14',
  },
  shield: {
    art: (
      <>
        <path d="M60 14L92 25V49C92 70 78 83 60 90C42 83 28 70 28 49V25Z" fill="var(--sticker-violet)" {...LINE} />
        <path d="M53 68l5 5 10-10" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    eyes: [{ x: 51, y: 42 }, { x: 69, y: 42 }],
    eyeScale: 0.9,
    mouth: { x: 60, y: 53 },
    cheeks: [{ x: 42, y: 52 }, { x: 78, y: 52 }],
    shoulders: [{ x: 29, y: 46 }, { x: 91, y: 46 }],
    hips: [{ x: 54, y: 86 }, { x: 66, y: 86 }],
  },
};

type Pose = 'down' | 'up' | 'hang';

const POSES: Record<MascotMood, [Pose, Pose]> = {
  happy: ['down', 'down'],
  wave: ['up', 'down'],
  celebrate: ['up', 'up'],
  surprised: ['up', 'up'],
  sad: ['hang', 'hang'],
  sleep: ['hang', 'hang'],
  wink: ['down', 'up'],
};

const LOOKS: Record<MascotMood, [EyeLook, EyeLook]> = {
  happy: ['open', 'open'],
  wave: ['open', 'open'],
  celebrate: ['open', 'open'],
  surprised: ['wide', 'wide'],
  sad: ['down', 'down'],
  sleep: ['closed', 'closed'],
  wink: ['open', 'wink'],
};

const CHEERFUL: ReadonlySet<MascotMood> = new Set(['happy', 'wave', 'celebrate', 'wink']);

/** An arm from the shoulder `s`; `side` is -1 for the left one. Returns the path and the glove. */
function arm(s: Point, side: -1 | 1, pose: Pose): { d: string; hand: Point; turn: number } {
  const x = (dx: number) => s.x + side * dx;
  if (pose === 'up') {
    return { d: `M${s.x} ${s.y}C${x(12)} ${s.y - 2} ${x(16)} ${s.y - 12} ${x(15)} ${s.y - 22}`, hand: { x: x(15), y: s.y - 28 }, turn: side * 12 };
  }
  if (pose === 'hang') {
    return { d: `M${s.x} ${s.y}C${x(4)} ${s.y + 6} ${x(5)} ${s.y + 14} ${x(5)} ${s.y + 22}`, hand: { x: x(5), y: s.y + 28 }, turn: 180 };
  }
  return { d: `M${s.x} ${s.y}C${x(10)} ${s.y + 2} ${x(14)} ${s.y + 10} ${x(13)} ${s.y + 18}`, hand: { x: x(13), y: s.y + 24 }, turn: 180 - side * 10 };
}

/** Feet stand on this line of the board, whatever the body. */
const FLOOR = 101;

function leg(h: Point, side: -1 | 1): string {
  const span = FLOOR - h.y;
  return `M${h.x} ${h.y}C${h.x + side} ${h.y + span * 0.4} ${h.x + side * 3} ${h.y + span * 0.75} ${h.x + side * 5} ${FLOOR}`;
}

/** The mascot as SVG content on the 120×120 board, for composing into a bigger picture (the logo). */
export function MascotFigure({ kind, mood = 'happy' }: { kind: MascotKind; mood?: MascotMood }) {
  const body = BODIES[kind];
  const [leftPose, rightPose] = POSES[mood];
  const [leftLook, rightLook] = LOOKS[mood];
  const left = arm(body.shoulders[0], -1, leftPose);
  const right = arm(body.shoulders[1], 1, rightPose);
  const cheerful = CHEERFUL.has(mood);
  const waving = mood === 'wave';

  return (
    <g className="m-figure">
      {body.hips.map((hip, index) => {
        const side = index === 0 ? -1 : 1;
        return (
          <g key={side}>
            <Limb d={leg(hip, side)} />
            <Shoe at={{ x: hip.x + side * 9, y: FLOOR + 3 }} flip={side === 1} />
          </g>
        );
      })}
      <g className="m-breathe">
        <g
          className={waving ? 'm-wave' : undefined}
          style={waving ? { transformOrigin: `${body.shoulders[0].x}px ${body.shoulders[0].y}px` } : undefined}
        >
          <Limb d={left.d} />
          <Glove at={left.hand} turn={left.turn} />
        </g>
        <Limb d={right.d} />
        <Glove at={right.hand} turn={right.turn} />
        {body.art}
        <Eye at={body.eyes[0]} look={leftLook} scale={body.eyeScale} side={-1} />
        <Eye at={body.eyes[1]} look={rightLook} scale={body.eyeScale} side={1} />
        {cheerful && body.cheeks && <Cheeks at={body.cheeks} color={body.cheekColor} />}
        {cheerful && body.tick ? (
          <path d={body.tick} fill="none" stroke={OUTLINE} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Mouth at={body.mouth} mood={mood} />
        )}
      </g>
      {mood === 'sleep' && (
        <g fill="var(--ink)" fontFamily="var(--font-body-face), sans-serif" fontWeight={700}>
          <text className="m-zzz" x={88} y={30} fontSize={14}>
            z
          </text>
          <text className="m-zzz m-zzz-late" x={98} y={17} fontSize={11}>
            z
          </text>
        </g>
      )}
      {mood === 'celebrate' && (
        <>
          <Sparkle at={{ x: 14, y: 30 }} scale={0.8} color="var(--sticker-sun)" />
          <Sparkle at={{ x: 106, y: 20 }} scale={0.7} color="var(--sticker-lavender)" late />
        </>
      )}
    </g>
  );
}

// Each kind blinks on its own beat, so a page of mascots never blinks in unison.
const BLINK_DELAY: Record<MascotKind, number> = { yoyo: 0, coin: 1.1, heart: 2.3, bolt: 0.6, star: 3.1, key: 1.7, tag: 2.8, check: 0.3, shield: 3.6 };

type MascotProps = {
  kind: MascotKind;
  mood?: MascotMood;
  /** Rendered size: px, or any CSS length (e.g. `1.3em` to stand in a line of display type). */
  size?: number | string;
  /** Gives the mascot a meaning for assistive tech; without it the mascot is decorative. */
  label?: string;
  className?: string;
};

/**
 * A living sticker: it breathes and blinks, follows the pointer with its eyes, hops on hover and
 * bounces when clicked. Everything holds still under reduced motion.
 */
export function Mascot({ kind, mood = 'happy', size = 120, label, className = '' }: MascotProps) {
  const root = useRef<HTMLSpanElement>(null);
  const [bouncing, setBouncing] = useState(false);
  useEyeTracking(root, `${kind}:${mood}`);

  function onAnimationEnd(event: AnimationEvent<HTMLSpanElement>) {
    if (event.animationName === 'm-boing') setBouncing(false);
  }

  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  const style = { width: size, height: size, '--m-blink-delay': `${BLINK_DELAY[kind]}s` } as CSSProperties;

  return (
    <span
      ref={root}
      {...a11y}
      data-mascot={kind}
      data-mood={mood}
      data-boing={bouncing || undefined}
      style={style}
      className={`mascot ${className}`}
      onClick={() => {
        if (!prefersReducedMotion()) setBouncing(true);
      }}
      onAnimationEnd={onAnimationEnd}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <MascotFigure kind={kind} mood={mood} />
      </svg>
    </span>
  );
}
