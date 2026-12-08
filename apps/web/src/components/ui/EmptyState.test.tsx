import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('says what is empty in a title and a line, with a still mark as decoration only', () => {
    const { container } = render(<EmptyState title="No closed deals yet" body="Finished deals land here." />);
    expect(screen.getByRole('heading', { name: 'No closed deals yet' })).toBeInTheDocument();
    expect(screen.getByText('Finished deals land here.')).toBeInTheDocument();
    const art = container.querySelector('svg')!;
    expect(art.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(container.innerHTML).not.toMatch(/animate-/);
  });

  it('takes an action and a heading level', () => {
    render(
      <EmptyState
        title="Nothing yet"
        headingLevel={3}
        action={<button type="button">Open the catalog</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Nothing yet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the catalog' })).toBeInTheDocument();
  });

  it('fills the width of its column, with no narrow cap (owner, 2026-11-29: "too small in width")', () => {
    const { container } = render(<EmptyState title="Nothing yet" body="One line." />);
    const sheet = container.querySelector('[data-empty-state]')!;
    expect(sheet).toHaveClass('w-full');
    expect(sheet.className).not.toMatch(/max-w-/);
  });

  it('lays itself across the width when there is room — the mark and the words on the left, the next step on the right — and stacks on the centre axis when narrow', () => {
    const { container } = render(
      <EmptyState title="Nothing yet" body="One line." action={<button type="button">Go</button>} />,
    );
    const sheet = container.querySelector('[data-empty-state]')!;
    expect(sheet).toHaveClass('@container');
    const row = sheet.firstElementChild!;
    expect(row).toHaveClass('items-center', 'text-center', '@2xl:flex-row', '@2xl:text-left');
    expect(screen.getByRole('button', { name: 'Go' }).parentElement).toHaveClass(
      'justify-center',
      '@2xl:justify-end',
    );
  });

  it('keeps little air inside: no tall padding around a short message', () => {
    const { container } = render(<EmptyState title="Nothing yet" />);
    expect(container.querySelector('[data-empty-state]')!.className).not.toMatch(/py-1[0-9]/);
  });
});
