/**
 * The maths of the drop cursor (DropCursor.tsx), kept pure so it can be tested without WebGL.
 * Values come from the v16 concept (docs/design/concept-v16.html).
 */

/**
 * Whether the drops moved since the last drawn frame (more than a twentieth of a pixel or of a radius).
 * A still cursor needs no new frame: the full-screen shader is the costly part, so it is skipped.
 */
export function moved(prev: Float32Array, next: Float32Array, eps = 0.05): boolean {
  for (let i = 0; i < next.length; i++) if (Math.abs(next[i]! - prev[i]!) > eps) return true;
  return false;
}

/** Over these the native caret shows and the drop steps aside. */
const TYPING =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

/**
 * Whether the drop gives way to the native cursor here: in a text field (for the caret), and inside an
 * open modal dialog, which the browser draws in the top layer above the drop's canvas (owner,
 * 2026-11-14: "the cursor does not work in the card forms").
 */
export function stepsAside(node: Element | null): boolean {
  return !!node && (!!node.closest(TYPING) || !!node.closest('dialog[open]'));
}
