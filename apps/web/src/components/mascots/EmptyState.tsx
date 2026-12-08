import type { ReactNode } from 'react';
import type { MascotKind, MascotMood } from './cast';
import { Mascot } from './Mascot';

/** The flat tone each mascot stands on: its own sticker colour, softened for the page. */
const GROUND: Record<MascotKind, string> = {
  yoyo: 'var(--tone-blue)',
  coin: 'var(--tone-sun)',
  heart: 'var(--tone-ember)',
  bolt: 'var(--tone-ember)',
  star: 'var(--tone-lavender)',
  key: 'var(--tone-lavender)',
  tag: 'var(--tone-sun)',
  check: 'var(--tone-mint)',
  shield: 'var(--tone-violet)',
};

type EmptyStateProps = {
  mascot: MascotKind;
  mood?: MascotMood;
  title: string;
  /** The explanation under the title. */
  children?: ReactNode;
  /** Buttons or links: what to do next. */
  actions?: ReactNode;
  /** A smaller, side-by-side version for tabs and short lists. */
  compact?: boolean;
  heading?: 'h2' | 'h3';
  className?: string;
};

/**
 * What a list shows when it has nothing in it (DESIGN.md: no dashed boxes): a mascot in a mood that
 * fits the moment, a title, a line of explanation and, when there is one, the next step.
 */
export function EmptyState({ mascot, mood = 'happy', title, children, actions, compact = false, heading: Heading = 'h2', className = '' }: EmptyStateProps) {
  const size = compact ? 104 : 148;
  return (
    <section
      data-empty-state={mascot}
      className={`border-ink bg-surface rounded-card-xl flex border px-6 ${
        compact
          ? 'flex-col items-center gap-4 py-8 text-center sm:flex-row sm:gap-8 sm:px-8 sm:text-left'
          : 'flex-col items-center gap-5 py-12 text-center sm:py-14'
      } ${className}`}
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <span
          aria-hidden="true"
          className="absolute inset-x-[14%] bottom-[5%] h-[9%] rounded-[50%]"
          style={{ background: GROUND[mascot] }}
        />
        <Mascot kind={mascot} mood={mood} size={size} className="relative" />
      </div>
      <div className={`flex min-w-0 flex-col gap-3 ${compact ? 'items-center sm:items-start' : 'items-center'}`}>
        <Heading className="text-2xl leading-tight font-bold text-balance">{title}</Heading>
        {children && <div className="max-w-[52ch] leading-relaxed text-pretty">{children}</div>}
        {actions && <div className={`mt-1 flex flex-wrap gap-3 ${compact ? 'justify-center sm:justify-start' : 'justify-center'}`}>{actions}</div>}
      </div>
    </section>
  );
}
