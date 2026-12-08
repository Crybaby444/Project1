import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('names the empty list with a heading, explains it and offers the next step', () => {
    render(
      <EmptyState mascot="heart" mood="sad" title="No favourites yet" actions={<button type="button">Browse the catalog</button>}>
        Tap the heart on any item to keep it here for later.
      </EmptyState>,
    );
    const state = screen.getByRole('heading', { level: 2, name: 'No favourites yet' }).closest('section')!;
    expect(within(state).getByText('Tap the heart on any item to keep it here for later.')).toBeVisible();
    expect(within(state).getByRole('button', { name: 'Browse the catalog' })).toBeVisible();
    expect(state.querySelector('[data-mascot="heart"][data-mood="sad"]')).not.toBeNull();
  });

  it('draws no dashed box, and the mascot is decoration only', () => {
    const { container } = render(<EmptyState compact mascot="key" mood="sleep" title="No drafts" heading="h3" />);
    expect(screen.getByRole('heading', { level: 3, name: 'No drafts' })).toBeVisible();
    expect(container.innerHTML).not.toContain('border-dashed');
    expect(container.querySelector('[data-mascot]')).toHaveAttribute('aria-hidden', 'true');
  });
});
