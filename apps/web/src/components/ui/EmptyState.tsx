import type { ReactNode } from 'react';
import { Sheet } from './Sheet';

type EmptyStateProps = {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  /** The heading level in the page's outline (h2 by default). */
  headingLevel?: 2 | 3;
  className?: string;
};

/**
 * What an empty list shows: a quiet sheet like every other block (owner, 2026-11-26: no swinging yo-yo and
 * no poster-size title), on the centre axis (owner, 2026-11-29): a small empty-tray mark, the title at the
 * block step, one line of what to do, and the next step under it.
 */
export function EmptyState({ title, body, action, headingLevel = 2, className = '' }: EmptyStateProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <Sheet data-empty-state="" className={`mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-6 py-10 text-center sm:py-12 ${className}`}>
      <span aria-hidden="true" className="bg-accent-soft text-accent rounded-tile grid size-12 shrink-0 place-items-center">
        <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.6]">
          <path d="M4 13.5 6.2 6.6A2 2 0 0 1 8.1 5.2h7.8a2 2 0 0 1 1.9 1.4L20 13.5" />
          <path d="M4 13.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3.5h-4.5a1 1 0 0 0-.9.6l-.4.8a1 1 0 0 1-.9.6h-2.6a1 1 0 0 1-.9-.6l-.4-.8a1 1 0 0 0-.9-.6Z" />
        </svg>
      </span>
      <div className="flex min-w-0 flex-col items-center gap-1.5">
        <Heading className="type-block m-0 [overflow-wrap:anywhere]">{title}</Heading>
        {body ? <p className="text-ink/75 max-w-read m-0 text-sm leading-relaxed sm:text-base">{body}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap justify-center gap-2.5 pt-1">{action}</div> : null}
    </Sheet>
  );
}
