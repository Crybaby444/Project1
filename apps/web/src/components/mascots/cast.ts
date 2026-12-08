/**
 * Who the mascots are and the moods they show. Plain values, so server components can list them too
 * (a 'use client' module hands server code references, not arrays).
 */
export { MASCOT_MOODS, type MascotMood } from './parts';

/** The cast: the yo-yo hero of the logo and the stickers of the site, come alive. */
export const MASCOT_KINDS = ['yoyo', 'coin', 'heart', 'bolt', 'star', 'key', 'tag', 'check', 'shield'] as const;
export type MascotKind = (typeof MASCOT_KINDS)[number];
