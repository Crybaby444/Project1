'use client';

import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/** How far a pupil may travel from the middle of its eye, in its drawing's units (`data-pupil` overrides). */
export const PUPIL_REACH = 2.2;

/** Distance (px) at which a pupil looks all the way toward the pointer; closer, it moves less. */
const FULL_LOOK_PX = 200;

/** Where a pupil sits, relative to the middle of its eye, when the eye looks at `point`. */
export function pupilOffset(eye: { x: number; y: number }, point: { x: number; y: number }, reach = PUPIL_REACH) {
  const dx = point.x - eye.x;
  const dy = point.y - eye.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return { x: 0, y: 0 };
  const travel = Math.min(1, distance / FULL_LOOK_PX) * reach;
  return { x: (dx / distance) * travel, y: (dy / distance) * travel };
}

// One pointer listener for every mascot on the page, and at most one update per frame.
const pupils = new Set<SVGElement>();
let point: { x: number; y: number } | null = null;
let frame = 0;

function look() {
  frame = 0;
  if (!point) return;
  const height = window.innerHeight;
  for (const pupil of pupils) {
    const eye = pupil.parentElement?.getBoundingClientRect();
    if (!eye || eye.width === 0 || eye.bottom < 0 || eye.top > height) continue;
    const reach = Number(pupil.dataset.pupil) || PUPIL_REACH;
    const offset = pupilOffset({ x: eye.left + eye.width / 2, y: eye.top + eye.height / 2 }, point, reach);
    pupil.style.transform = `translate(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px)`;
  }
}

function onPointer(event: PointerEvent) {
  point = { x: event.clientX, y: event.clientY };
  if (!frame) frame = requestAnimationFrame(look);
}

/**
 * Makes the pupils inside `root` follow the pointer (and a tap on touch screens). `key` names what
 * is drawn, so new pupils are picked up when the mascot changes. Still under reduced motion.
 */
export function useEyeTracking(root: RefObject<Element | null>, key: string) {
  useEffect(() => {
    const element = root.current;
    if (!element || prefersReducedMotion()) return;
    const mine = [...element.querySelectorAll<SVGElement>('[data-pupil]')];
    if (mine.length === 0) return;
    if (pupils.size === 0) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('pointerdown', onPointer, { passive: true });
    }
    for (const pupil of mine) pupils.add(pupil);
    if (point && !frame) frame = requestAnimationFrame(look);
    return () => {
      for (const pupil of mine) pupils.delete(pupil);
      if (pupils.size === 0) {
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('pointerdown', onPointer);
      }
    };
  }, [root, key]);
}
