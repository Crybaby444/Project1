'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { HomeSlide } from '@/components/home-slides/HomeSlide';
import { useReducedMotion } from '@/components/motion/hooks';
import { money } from '@/lib/deals/money';

const PRICE = { min: 3, max: 80, start: 15 } as const;
const DAYS = { min: 1, max: 20, start: 6 } as const;
/** The thumb's diameter in px: the blue fill ends under its centre. */
const THUMB = 32;

/** A number that runs to its new value instead of jumping (an odometer feel); still with reduced motion. */
function useRunning(value: number): number {
  const still = useReducedMotion() || typeof requestAnimationFrame !== 'function';
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (still) {
      from.current = value;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 600);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 4));
      setShown(v);
      from.current = v;
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return still ? value : shown;
}

const RANGE =
  'relative z-10 h-10 w-full cursor-pointer appearance-none bg-transparent outline-none ' +
  '[&::-webkit-slider-runnable-track]:h-10 [&::-webkit-slider-runnable-track]:bg-transparent ' +
  '[&::-webkit-slider-thumb]:mt-1 [&::-webkit-slider-thumb]:size-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--ink)] [&::-webkit-slider-thumb]:shadow-[0_0_0_5px_var(--canvas)] [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 active:[&::-webkit-slider-thumb]:scale-110 ' +
  'focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-4 focus-visible:[&::-webkit-slider-thumb]:outline-[var(--accent)] ' +
  '[&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:size-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--ink)] [&::-moz-range-thumb]:shadow-[0_0_0_5px_var(--canvas)]';

/**
 * One of the calculator's two controls: the name and the value on one line, a flat track with its blue
 * fill drawn as an element (no gradient: owner, 2026-11-29), the two ends under it.
 */
function Range({
  label,
  value,
  min,
  max,
  valueText,
  minText,
  maxText,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  valueText: string;
  minText: string;
  maxText: string;
  onChange(value: number): void;
}) {
  const id = useId();
  const share = (value - min) / (max - min);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-base font-semibold sm:text-lg">
          {label}
        </label>
        <span
          aria-hidden="true"
          className="font-display text-4xl leading-none font-black tabular-nums sm:text-5xl"
        >
          {valueText}
        </span>
      </div>
      <div className="relative flex h-10 items-center">
        <span aria-hidden="true" className="bg-ink/15 absolute inset-x-0 h-1.5 rounded-full" />
        <span
          aria-hidden="true"
          className="bg-accent absolute left-0 h-1.5 rounded-full"
          style={{ width: `calc(${share * 100}% + ${(0.5 - share) * THUMB}px)` }}
        />
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          value={value}
          aria-valuetext={valueText}
          onChange={(e) => onChange(Number(e.target.value))}
          className={RANGE}
        />
      </div>
      <div
        aria-hidden="true"
        className="text-ink/70 flex justify-between text-xs font-semibold tabular-nums sm:text-sm"
      >
        <span>{minText}</span>
        <span>{maxText}</span>
      </div>
    </div>
  );
}

/**
 * Your things can earn (owner: keep it; 2026-11-29: "a beautiful calculator", a slide of its own). On the
 * flat moment slide (cream in the light theme, night in the dark) the month's rent is the one big figure on the page; the year under it; two sliders set the
 * day price and how many days a month the thing is out. The owner keeps the whole rent: the service fee is
 * the renter's. The call to lend is the next slide's, so it is not repeated here.
 */
export function LendCalculator() {
  const t = useTranslations('market.lend');
  const locale = useLocale();
  const [price, setPrice] = useState<number>(PRICE.start);
  const [days, setDays] = useState<number>(DAYS.start);
  const month = useRunning(price * days);
  const year = useRunning(price * days * 12);
  const euros = (v: number) => money(Math.round(v) * 100, locale).replace(/[.,]00(?=\D*$)/, '');

  return (
    <HomeSlide id="earn" tone="night" labelledBy="home-lend">
      <h2 id="home-lend" className="type-title max-w-[18ch] [overflow-wrap:anywhere]">
        {t('title')}
      </h2>
      <div className="flex flex-col items-center gap-4">
        <span className="text-ink/70 text-base font-semibold sm:text-lg">{t('month')}</span>
        <output
          data-lend-month=""
          aria-live="polite"
          className="font-display text-[clamp(5.5rem,min(17vw,25vh),17rem)] leading-[0.8] font-black tabular-nums"
        >
          {euros(month)}
        </output>
        <span data-lend-year="" className="text-ink/70 text-lg font-semibold tabular-nums sm:text-xl">
          {t('year')} <span className="text-ink">{euros(year)}</span>
        </span>
      </div>
      <div className="grid w-full max-w-5xl gap-10 text-left sm:grid-cols-2 sm:gap-20">
        <Range
          label={t('price')}
          value={price}
          min={PRICE.min}
          max={PRICE.max}
          valueText={euros(price)}
          minText={euros(PRICE.min)}
          maxText={euros(PRICE.max)}
          onChange={setPrice}
        />
        <Range
          label={t('days')}
          value={days}
          min={DAYS.min}
          max={DAYS.max}
          valueText={t('daysValue', { count: days })}
          minText={t('daysValue', { count: DAYS.min })}
          maxText={t('daysValue', { count: DAYS.max })}
          onChange={setDays}
        />
      </div>
      <p className="text-ink/70 max-w-read flex items-center gap-2 text-sm sm:text-base">
        <span aria-hidden="true" className="bg-accent size-1.5 shrink-0 rounded-full" />
        {t('note')}
      </p>
    </HomeSlide>
  );
}
