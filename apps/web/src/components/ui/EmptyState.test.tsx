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
    render(<EmptyState title="Nothing yet" headingLevel={3} action={<button type="button">Open the catalog</button>} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Nothing yet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the catalog' })).toBeInTheDocument();
  });

  it('sits on the centre axis: the mark, the title, the line and the next step under each other (owner, 2026-11-29)', () => {
    const { container } = render(<EmptyState title="Nothing yet" body="One line." action={<button type="button">Go</button>} />);
    expect(container.querySelector('[data-empty-state]')).toHaveClass('items-center', 'text-center');
    expect(screen.getByRole('button', { name: 'Go' }).parentElement).toHaveClass('justify-center');
  });

  it('can span its column instead of the 48rem default (the profile, beside the person’s card)', () => {
    const { container } = render(<EmptyState title="Nothing yet" wide />);
    expect(container.querySelector('[data-empty-state]')).not.toHaveClass('max-w-3xl');
  });
});
