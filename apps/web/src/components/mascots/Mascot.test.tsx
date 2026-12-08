import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { MASCOT_KINDS, MASCOT_MOODS } from './cast';
import { pupilOffset } from './eyes';
import { Mascot } from './Mascot';

describe('Mascot', () => {
  it('is hidden from assistive tech when decorative, and an image with a name when labelled', () => {
    const { container } = render(<Mascot kind="coin" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    render(<Mascot kind="heart" label="Yoyo heart" />);
    expect(screen.getByRole('img', { name: 'Yoyo heart' })).toBeInTheDocument();
  });

  it.each(MASCOT_KINDS)('draws the %s in every mood, with eyes that can follow the pointer when open', (kind) => {
    for (const mood of MASCOT_MOODS) {
      const { container, unmount } = render(<Mascot kind={kind} mood={mood} />);
      const pupils = container.querySelectorAll('[data-pupil]').length;
      if (mood === 'sleep') expect(pupils, `${kind} asleep`).toBe(0);
      else if (mood === 'wink') expect(pupils, `${kind} winking`).toBe(1);
      else expect(pupils, `${kind} ${mood}`).toBe(2);
      expect(container.querySelector('.m-wave') !== null, `${kind} ${mood} waves`).toBe(mood === 'wave');
      unmount();
    }
  });

  it('bounces once per click and is ready to bounce again when the bounce ends', async () => {
    render(<Mascot kind="star" label="Star" />);
    const mascot = screen.getByRole('img', { name: 'Star' });
    await userEvent.click(mascot);
    expect(mascot).toHaveAttribute('data-boing', 'true');
    fireEvent.animationEnd(mascot, { animationName: 'm-boing' });
    expect(mascot).not.toHaveAttribute('data-boing');
  });

  it('does not bounce or follow the pointer for people who prefer reduced motion', async () => {
    stubMatchMedia(true);
    render(<Mascot kind="tag" label="Tag" />);
    const mascot = screen.getByRole('img', { name: 'Tag' });
    await userEvent.click(mascot);
    expect(mascot).not.toHaveAttribute('data-boing');
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 500, clientY: 500 }));
    });
    for (const pupil of mascot.querySelectorAll<SVGElement>('[data-pupil]')) expect(pupil.style.transform).toBe('');
  });

  it('takes a CSS size, so it can stand in a line of display type', () => {
    const { container } = render(<Mascot kind="yoyo" size="1.4em" />);
    expect((container.firstChild as HTMLElement).style.width).toBe('1.4em');
  });
});

describe('pupilOffset', () => {
  it('looks all the way toward a far point and less toward a near one', () => {
    const far = pupilOffset({ x: 0, y: 0 }, { x: 1000, y: 0 });
    expect(far.x).toBeCloseTo(2.2);
    expect(far.y).toBeCloseTo(0);
    const near = pupilOffset({ x: 0, y: 0 }, { x: 0, y: 100 });
    expect(near.x).toBeCloseTo(0);
    expect(near.y).toBeCloseTo(1.1);
  });

  it('stays in the middle when the point is on the eye, and scales with the reach given', () => {
    expect(pupilOffset({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({ x: 0, y: 0 });
    expect(pupilOffset({ x: 0, y: 0 }, { x: -400, y: 0 }, 1).x).toBeCloseTo(-1);
  });
});
