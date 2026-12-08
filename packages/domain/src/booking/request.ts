import { daysIn, firstConflict, localDateIn, validateRentalPeriod } from '../dates';
import type { Period } from '../dates';
import { DomainError } from '../errors';
import { requireId } from '../ids';
import type { Cents } from '../money';
import { PRICING_LIMITS, quote } from '../pricing';
import { serviceFeeAt } from '../settings';
import type { ListingPricing } from '../pricing';
import { checkContext, checkDate, ttl } from './transitions';
import type { BookingSnapshot, DecideContext, Decision } from './types';

export interface RequestInput {
  readonly id: string;
  readonly listingId: string;
  readonly renterId: string;
  readonly ownerId: string;
  readonly period: Period;
  /** The item's time zone. */
  readonly timeZone: string;
  /** When the renter signed up: their first days pay no fee (`welcomeFeeDays`). */
  readonly renterJoinedAt?: Date;
  readonly pricing: ListingPricing;
  /** The daily price of an accepted offer (spec §4.6). */
  readonly agreedDailyCents?: Cents;
  /** Periods taken by other bookings and the owner's closed days. */
  readonly blocked: readonly Period[];
}

/**
 * Step 1 of a deal: the renter asks for dates. Checks that the renter is not the owner, that the
 * period starts between today (in the item's time zone) and `maxAdvanceDays` ahead and fits the
 * listing's length limits, that the dates are free, and that an agreed price (an accepted offer) is a
 * real price; then prices the rental at the cheaper of the agreed and the listed price. The owner has `requestTtlHours` to answer, but no longer than the end of
 * the first rental day.
 */
export function createRequest(input: RequestInput, ctx: DecideContext): Decision {
  checkContext(ctx);
  for (const field of ['id', 'listingId', 'renterId', 'ownerId'] as const) requireId(input[field], field);
  if (input.renterId === input.ownerId) {
    throw new DomainError('CANNOT_RENT_OWN', { userId: input.renterId });
  }
  validateRentalPeriod(input.period, {
    today: localDateIn(ctx.now, input.timeZone),
    minDays: input.pricing.minDays,
    maxDays: input.pricing.maxDays,
    maxAdvanceDays: ctx.settings.maxAdvanceDays,
  });
  const conflict = firstConflict(input.period, input.blocked);
  if (conflict !== null) throw new DomainError('DATES_UNAVAILABLE', { conflict });
  // An agreed price comes from an offer the owner accepted (checked against the listing when it was made). It
  // outlives a later change of the listed price: the renter pays whichever is cheaper (`quote`), so a price
  // cut never strands an accepted offer, and a price rise never undoes what the owner agreed to.
  if (input.agreedDailyCents !== undefined) {
    const agreed = input.agreedDailyCents;
    if (
      !Number.isSafeInteger(agreed) ||
      agreed < PRICING_LIMITS.dailyCents.min ||
      agreed > PRICING_LIMITS.dailyCents.max
    ) {
      throw new DomainError('INVALID_OFFER', {
        offerDailyCents: agreed,
        dailyCents: input.pricing.dailyCents,
      });
    }
  }

  // The fee is decided now and frozen into the booking: a later change of settings never alters it.
  const fee = serviceFeeAt(ctx.settings, ctx.now, input.timeZone, input.renterJoinedAt ?? null);
  const priced = quote({
    pricing: input.pricing,
    days: daysIn(input.period),
    servicePercent: fee.percent,
    servicePromoUntil: fee.promoUntil,
    ...(input.agreedDailyCents === undefined ? {} : { agreedDailyCents: input.agreedDailyCents }),
  });
  const expiresAt = checkDate(ttl(ctx.now, ctx.settings.requestTtlHours, input), 'timers.REQUEST_EXPIRY');
  const next: BookingSnapshot = {
    id: input.id,
    listingId: input.listingId,
    renterId: input.renterId,
    ownerId: input.ownerId,
    status: 'REQUESTED',
    period: input.period,
    timeZone: input.timeZone,
    quote: priced,
    timers: { REQUEST_EXPIRY: expiresAt },
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  return {
    next,
    effects: [
      { kind: 'SCHEDULE', timer: 'REQUEST_EXPIRY', at: expiresAt },
      { kind: 'NOTIFY', to: 'OWNER', template: 'REQUESTED' },
      { kind: 'SYSTEM_MESSAGE', template: 'REQUESTED' },
    ],
  };
}
