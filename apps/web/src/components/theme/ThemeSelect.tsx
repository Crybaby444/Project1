'use client';

import { THEME_PREFERENCES } from '@yoyo/shared';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useThemeChoice } from './use-theme-choice';

/** System / Light / Dark as a segmented radio group (settings). */
export function ThemeSelect({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('theme');
  const { preference, choose } = useThemeChoice();
  const legendId = useId();

  return (
    <fieldset
      role="radiogroup"
      aria-labelledby={legendId}
      className={compact ? 'flex items-center' : 'flex flex-col gap-1.5'}
    >
      <legend id={legendId} className={compact ? 'sr-only' : 'type-label mb-1.5'}>
        {t('label')}
      </legend>
      <div
        className={
          compact
            ? 'flex flex-wrap gap-1'
            : 'border-ink bg-surface rounded-pill grid w-full grid-cols-3 gap-1 border p-1 sm:flex sm:w-fit'
        }
      >
        {THEME_PREFERENCES.map((option) => (
          <label key={option} className="relative flex-1 sm:flex-none">
            <input
              type="radio"
              name={`${legendId}-theme`}
              value={option}
              checked={preference === option}
              onChange={() => choose(option)}
              className="peer sr-only"
            />
            <span
              className={
                compact
                  ? 'peer-checked:text-ink peer-focus-visible:outline-accent text-ink/70 hover:text-ink flex min-h-10 cursor-pointer items-center px-3 text-xs font-bold tracking-[0.03em] whitespace-nowrap uppercase decoration-1 underline-offset-4 transition-colors duration-200 select-none peer-checked:underline peer-focus-visible:outline-2'
                  : 'peer-checked:bg-accent peer-checked:text-accent-fg hover:bg-mist peer-checked:hover:bg-accent rounded-pill ease-yoyo peer-focus-visible:outline-accent flex min-h-10 cursor-pointer items-center justify-center px-2 text-xs font-bold tracking-[0.03em] whitespace-nowrap uppercase transition-[background-color,color,transform] duration-200 select-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 active:scale-[0.96] sm:px-4 sm:text-sm'
              }
            >
              {t(option)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
