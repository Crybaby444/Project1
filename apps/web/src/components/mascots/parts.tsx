/*
 * The drawing kit of the mascots, on a 120×120 board: rubber-hose limbs, white gloves, big shoes,
 * eyes whose pupils follow the pointer (eyes.ts moves every `[data-pupil]`, as far as its value) and mouths for each mood.
 * Outlines stay black in both themes, as on every sticker; the dark theme adds a white die-cut edge
 * around the whole mascot (styles/mascots.css).
 */

export const OUTLINE = '#000';

export type Point = { x: number; y: number };

export const MASCOT_MOODS = ['happy', 'wave', 'sad', 'sleep', 'surprised', 'wink', 'celebrate'] as const;
export type MascotMood = (typeof MASCOT_MOODS)[number];

export type EyeLook = 'open' | 'wide' | 'down' | 'closed' | 'wink';

/** A rubber-hose arm or leg. */
export function Limb({ d }: { d: string }) {
  return <path d={d} fill="none" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" />;
}

/** A white cartoon glove; fingers point up before `turn` (degrees) rotates it. */
export function Glove({ at, turn = 0, scale = 0.85 }: { at: Point; turn?: number; scale?: number }) {
  return (
    <g transform={`translate(${at.x} ${at.y}) rotate(${turn}) scale(${scale})`}>
      <path
        d="M-9 8C-13 0-12-10-6-13C-2-15 2-15 5-13C9-14 12-11 11-7C14-6 15-2 13 1C14 4 12 7 9 8Z"
        fill="#fff"
        stroke={OUTLINE}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d="M-4-1V4M0-2V4M4-1V4" stroke={OUTLINE} strokeWidth={2} strokeLinecap="round" />
      <rect x={-10} y={7} width={20} height={8} rx={4} fill="#fff" stroke={OUTLINE} strokeWidth={2.5} />
    </g>
  );
}

/** A big black shoe with a shine; `flip` mirrors it for the right foot. */
export function Shoe({ at, flip = false }: { at: Point; flip?: boolean }) {
  return (
    <g transform={`translate(${at.x} ${at.y})${flip ? ' scale(-1 1)' : ''}`}>
      <path d="M-13 3C-13-5-4-8 4-6C11-5 15-1 14 3Z" fill={OUTLINE} />
      <path d="M-8-3C-5-5-1-5 2-4" stroke="#fff" strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </g>
  );
}

/**
 * One eye. Open eyes blink (class m-eye) and carry a pupil for eyes.ts to move; `down` looks down
 * under a worried brow; `closed` sleeps; `wink` is a happy arc. `side` is -1 for the left eye.
 */
export function Eye({ at, look = 'open', scale = 1, side }: { at: Point; look?: EyeLook; scale?: number; side: -1 | 1 }) {
  const { x, y } = at;
  const s = scale;
  const line = 2.4 * Math.min(1, Math.max(0.65, s));
  if (look === 'closed') {
    return <path d={`M${x - 6 * s} ${y}Q${x} ${y + 5 * s} ${x + 6 * s} ${y}`} fill="none" stroke={OUTLINE} strokeWidth={line} strokeLinecap="round" />;
  }
  if (look === 'wink') {
    return <path d={`M${x - 6 * s} ${y + 2 * s}Q${x} ${y - 5 * s} ${x + 6 * s} ${y + 2 * s}`} fill="none" stroke={OUTLINE} strokeWidth={line} strokeLinecap="round" />;
  }
  const wide = look === 'wide';
  const pupilY = y + (look === 'down' ? 2.6 : 1.2) * s;
  return (
    <>
      <g className="m-eye">
        <ellipse cx={x} cy={y} rx={(wide ? 7 : 6) * s} ry={(wide ? 9.6 : 8.4) * s} fill="#fff" stroke={OUTLINE} strokeWidth={line * 0.85} />
        <g data-pupil={(2.2 * s).toFixed(2)}>
          <ellipse cx={x + 0.5 * s} cy={pupilY} rx={(wide ? 2.6 : 3.4) * s} ry={(wide ? 3.8 : 5.2) * s} fill={OUTLINE} />
          <ellipse cx={x - 0.6 * s} cy={pupilY - 2.4 * s} rx={1.1 * s} ry={1.7 * s} fill="#fff" />
        </g>
      </g>
      {look === 'down' && (
        <path
          d={`M${x + side * 6 * s} ${y - 10 * s}L${x - side * 5 * s} ${y - 13.5 * s}`}
          stroke={OUTLINE}
          strokeWidth={line}
          strokeLinecap="round"
        />
      )}
    </>
  );
}

/** The mouth for a mood: an open smile with a tongue, a grin, a frown, an "o", a smirk. */
export function Mouth({ at, mood }: { at: Point; mood: MascotMood }) {
  const { x, y } = at;
  switch (mood) {
    case 'sad':
      return <path d={`M${x - 6} ${y + 3}Q${x} ${y - 3} ${x + 6} ${y + 3}`} fill="none" stroke={OUTLINE} strokeWidth={2.6} strokeLinecap="round" />;
    case 'surprised':
      return <ellipse cx={x} cy={y + 1} rx={3.4} ry={4.4} fill={OUTLINE} />;
    case 'sleep':
      return <ellipse cx={x} cy={y + 1} rx={2.2} ry={2.6} fill={OUTLINE} />;
    case 'wink':
      return <path d={`M${x - 7} ${y}Q${x} ${y + 7} ${x + 7} ${y - 1}`} fill="none" stroke={OUTLINE} strokeWidth={2.6} strokeLinecap="round" />;
    case 'celebrate':
      return (
        <>
          <path d={`M${x - 10} ${y - 1}Q${x} ${y + 13} ${x + 10} ${y - 1}Q${x} ${y + 2} ${x - 10} ${y - 1}Z`} fill={OUTLINE} stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={`M${x - 5} ${y + 6}Q${x} ${y + 10} ${x + 5} ${y + 6}Q${x} ${y + 3.8} ${x - 5} ${y + 6}Z`} fill="var(--sticker-ember)" />
        </>
      );
    default:
      return (
        <>
          <path d={`M${x - 8} ${y}Q${x} ${y + 10} ${x + 8} ${y}Q${x} ${y + 3} ${x - 8} ${y}Z`} fill={OUTLINE} stroke={OUTLINE} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={`M${x - 4} ${y + 5}Q${x} ${y + 8.5} ${x + 4} ${y + 5}Q${x} ${y + 3.2} ${x - 4} ${y + 5}Z`} fill="var(--sticker-ember)" />
        </>
      );
  }
}

/** Two round blush spots. */
export function Cheeks({ at, color = 'var(--sticker-ember)' }: { at: [Point, Point]; color?: string }) {
  return (
    <>
      <circle cx={at[0].x} cy={at[0].y} r={3} fill={color} />
      <circle cx={at[1].x} cy={at[1].y} r={3} fill={color} />
    </>
  );
}

/** A four-pointed sparkle. The outer group places it, so the twinkle can scale the inner path. */
export function Sparkle({ at, scale = 1, color, late = false }: { at: Point; scale?: number; color: string; late?: boolean }) {
  return (
    <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
      <path
        className={`m-sparkle${late ? ' m-sparkle-late' : ''}`}
        d="M0-10C2-3 3-2 10 0C3 2 2 3 0 10C-2 3-3 2-10 0C-3-2-2-3 0-10Z"
        fill={color}
        stroke={OUTLINE}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </g>
  );
}
