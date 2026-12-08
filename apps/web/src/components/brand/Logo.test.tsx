import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LogoCompact, LogoEmblem } from './Logo';

describe('Logo', () => {
  it('reads as "Yoyo" in the header, with the hero head that watches the pointer', () => {
    render(<LogoCompact />);
    const logo = screen.getByRole('img', { name: 'Yoyo' });
    expect(logo.querySelectorAll('[data-pupil]')).toHaveLength(2);
    expect(logo.textContent).toBe('YOYO');
  });

  it('shows the full emblem: the waving hero on the wordmark, the motto and the ribbon', () => {
    render(<LogoEmblem />);
    const emblem = screen.getByRole('img', { name: 'Yoyo' });
    expect(emblem.textContent).toContain('RENT IT · USE IT · BRING IT BACK');
    expect(emblem.textContent).toContain('EST. 2026 · RIGA');
    expect(emblem.querySelector('.m-wave')).not.toBeNull();
  });
});
