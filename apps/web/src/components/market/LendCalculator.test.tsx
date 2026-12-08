import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { stubMatchMedia } from '@/test/match-media';
import { renderWithIntl } from '@/test/render';
import { LendCalculator } from './LendCalculator';

const t = en.market.lend;
const month = () => document.querySelector('[data-lend-month]') as HTMLElement;
const year = () => document.querySelector('[data-lend-year]') as HTMLElement;

describe('LendCalculator (the home’s third slide)', () => {
  it('starts at 15 € a day for 6 days: 90 € a month and 1,080 € a year', async () => {
    renderWithIntl(<LendCalculator />);
    expect(screen.getByRole('heading', { level: 2, name: t.title })).toBeInTheDocument();
    await screen.findByText((_, el) => el === month() && /90/.test(el.textContent ?? ''));
    expect(year().textContent?.replace(/\D/g, '')).toBe('1080');
  });

  it('recounts as the sliders move, and names each value for a screen reader', async () => {
    // With reduced motion the figures land at once: the count is checked, not the animation's timing.
    stubMatchMedia(true);
    renderWithIntl(<LendCalculator />);
    const price = screen.getByRole('slider', { name: t.price });
    const days = screen.getByRole('slider', { name: t.days });
    fireEvent.change(price, { target: { value: '20' } });
    fireEvent.change(days, { target: { value: '10' } });
    expect(price).toHaveAttribute('aria-valuetext', expect.stringContaining('20'));
    expect(days).toHaveAttribute('aria-valuetext', '10 days');
    expect(month().textContent?.replace(/\D/g, '')).toBe('200');
    expect(year().textContent?.replace(/\D/g, '')).toBe('2400');
  });

  it('is flat (no gradient fill on the tracks) and leaves the call to lend to the slide after it', () => {
    renderWithIntl(<LendCalculator />);
    for (const slider of screen.getAllByRole('slider'))
      expect(slider.getAttribute('style') ?? '').not.toMatch(/gradient/);
    expect(screen.queryByRole('link')).toBeNull();
  });
});
