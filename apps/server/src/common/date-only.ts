const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CALENDAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export function toDateOnly(value: string | Date): string {
    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }

    const dateOnly = value.slice(0, 10);
    if (!DATE_ONLY_PATTERN.test(dateOnly)) {
        throw new Error(`Invalid date value: ${value}`);
    }

    return dateOnly;
}

export function toUtcStartOfDay(dateOnly: string): Date {
    return new Date(`${toDateOnly(dateOnly)}T00:00:00.000Z`);
}

export function addUtcDays(dateOnly: string, days: number): string {
    const date = new Date(`${dateOnly}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function buildAnchoredBillingPeriod(
    targetPeriod: string,
    anchorDate: string,
): { periodStart: string; periodEnd: string } {
    const match = CALENDAR_MONTH_PATTERN.exec(targetPeriod);
    if (!match) {
        throw new Error('targetPeriod must use YYYY-MM format');
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month < 1 || month > 12) {
        throw new Error('targetPeriod month must be between 01 and 12');
    }

    const anchorDay = new Date(`${toDateOnly(anchorDate)}T00:00:00.000Z`)
        .getUTCDate();
    const periodStart = createAnchoredDate(year, month - 1, anchorDay);
    const nextPeriodStart = createAnchoredDate(year, month, anchorDay);

    return {
        periodStart,
        periodEnd: addUtcDays(nextPeriodStart, -1),
    };
}

function createAnchoredDate(
    year: number,
    zeroBasedMonth: number,
    anchorDay: number,
): string {
    const normalizedMonth = new Date(Date.UTC(year, zeroBasedMonth, 1));
    const normalizedYear = normalizedMonth.getUTCFullYear();
    const normalizedMonthIndex = normalizedMonth.getUTCMonth();
    const finalDay = new Date(
        Date.UTC(normalizedYear, normalizedMonthIndex + 1, 0),
    ).getUTCDate();

    return new Date(
        Date.UTC(
            normalizedYear,
            normalizedMonthIndex,
            Math.min(anchorDay, finalDay),
        ),
    )
        .toISOString()
        .slice(0, 10);
}
