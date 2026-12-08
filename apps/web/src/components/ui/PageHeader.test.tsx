import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('composes the head on the centre axis by default (owner, 2026-11-29: centre the whole design)', () => {
    render(
      <PageHeader
        title="Catalog"
        count={12}
        crumbs={<nav aria-label="Crumbs">Home</nav>}
        action={<button type="button">Act</button>}
      />,
    );
    const header = screen.getByRole('banner');
    expect(header).toHaveAttribute('data-align', 'center');
    expect(header).toHaveClass('items-center', 'text-center');
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('justify-center');
    // The actions sit under the title, centred, not pushed to the right edge.
    expect(screen.getByRole('button', { name: 'Act' }).parentElement).toHaveClass('justify-center');
  });

  it('keeps the start-aligned head where a page asks for it', () => {
    render(<PageHeader title="Deal" align="start" />);
    const header = screen.getByRole('banner');
    expect(header).toHaveAttribute('data-align', 'start');
    expect(header).not.toHaveClass('items-center');
  });

  it('lets what works on the whole page span the full width under a centred head', () => {
    render(
      <PageHeader title="Tools">
        <p>Chips</p>
      </PageHeader>,
    );
    expect(screen.getByText('Chips').parentElement).toHaveClass('w-full');
  });

  it('shows no zero beside the title: a count appears once there is something to count', () => {
    render(<PageHeader title="Messages" count={0} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Messages');
  });
});
