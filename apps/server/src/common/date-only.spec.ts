import { describe, expect, it } from 'vitest';
import { buildAnchoredBillingPeriod, toUtcStartOfDay, } from './date-only';

describe('date-only utilities', () => {
    it('creates UTC period boundaries independent of server timezone', () => {
        expect(toUtcStartOfDay('2026-07-12').toISOString()).toBe(
            '2026-07-12T00:00:00.000Z',
        );
    });

    it('preserves the organization billing-cycle anchor day', () => {
        expect(
            buildAnchoredBillingPeriod('2026-07', '2026-06-12'),
        ).toEqual({
            periodStart: '2026-07-12',
            periodEnd: '2026-08-11',
        });
    });

    it('clamps month-end anchors without producing invalid dates', () => {
        expect(
            buildAnchoredBillingPeriod('2026-02', '2026-01-31'),
        ).toEqual({
            periodStart: '2026-02-28',
            periodEnd: '2026-03-30',
        });
    });
});
