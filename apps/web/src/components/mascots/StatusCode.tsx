import { displayFit } from '@/lib/display-fit';
import type { MascotKind, MascotMood } from './cast';
import { Mascot } from './Mascot';

type StatusCodeProps = {
  /** The digits around the mascot: "4" and "4" for 404, "5" and "0" for 500. */
  left: string;
  right: string;
  /** The round mascot that stands in for the middle zero. */
  kind: MascotKind;
  mood: MascotMood;
};

/**
 * A big status code whose middle zero is a mascot: the yo-yo that rolled away (404), the coin that
 * dropped (500). Decorative; the page's h1 says what happened.
 */
export function StatusCode({ left, right, kind, mood }: StatusCodeProps) {
  return (
    <p
      aria-hidden="true"
      style={displayFit(`${left}00${right}`, { min: '3rem', max: '10rem' })}
      className="font-display text-display-fit flex items-center justify-center leading-[0.8] font-black"
    >
      <span>{left}</span>
      <Mascot kind={kind} mood={mood} size="1.4em" className="-mx-[0.12em] translate-y-[0.06em]" />
      <span>{right}</span>
    </p>
  );
}
