import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { fakeApi, meRoute, testUser } from '@/test/fake-api';
import { renderWithSession } from '@/test/render';
import { FirstSteps } from './FirstSteps';

const routes = {
  'GET /api/v1/me/listings': { status: 200, body: { items: [] } },
  'GET /api/v1/me/badges': {
    status: 200,
    body: {
      messages: 0,
      notifications: 0,
      deals: { renter: { open: 0, needsAction: 0 }, owner: { open: 0, needsAction: 0 } },
    },
  },
};

describe('FirstSteps', () => {
  it('shows a new account where it is: the account counts, what is left links to its place', async () => {
    const user = testUser({
      emailVerified: true,
      identityVerified: false,
      about: null,
      city: null,
      createdAt: new Date().toISOString(),
    });
    const api = fakeApi({ ...meRoute(user), ...routes });
    renderWithSession(<FirstSteps />, { client: api.client });
    expect(await screen.findByRole('heading', { name: en.firstSteps.title })).toBeVisible();
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: new RegExp(en.firstSteps.steps.identity.title) }),
    ).toHaveAttribute('href', '/verify-identity');
    expect(screen.getByText(en.firstSteps.welcome)).toBeVisible();
  });

  it('reads at a glance across its column: a bar of five steps with the done ones filled, then the steps as rows', async () => {
    const user = testUser({
      emailVerified: true,
      identityVerified: false,
      about: null,
      city: null,
      createdAt: new Date().toISOString(),
    });
    const api = fakeApi({ ...meRoute(user), ...routes });
    const { container } = renderWithSession(<FirstSteps tone="quiet" />, { client: api.client });
    await screen.findByRole('heading', { name: en.firstSteps.title });
    const sheet = container.querySelector('[data-first-steps]')!;
    // It spans the profile's content column, level with the tabs and the items under it.
    expect(sheet).toHaveClass('w-full');
    expect(sheet).not.toHaveClass('max-w-3xl');
    const segments = sheet.querySelectorAll('[data-progress] > span');
    expect(segments).toHaveLength(5);
    expect([...segments].filter((segment) => segment.hasAttribute('data-done'))).toHaveLength(2);
    expect(sheet.querySelector('ol')).toHaveClass('divide-y');
  });

  it('is gone after the first month', async () => {
    const user = testUser({
      emailVerified: false,
      createdAt: new Date(Date.now() - 40 * 24 * 3600 * 1000).toISOString(),
    });
    const api = fakeApi({ ...meRoute(user), ...routes });
    const { container } = renderWithSession(<FirstSteps />, { client: api.client });
    await new Promise((r) => setTimeout(r, 50));
    expect(container.querySelector('[data-first-steps]')).toBeNull();
  });
});
