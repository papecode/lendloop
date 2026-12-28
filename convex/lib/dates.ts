import { ConvexError } from "convex/values";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LOAN_DAYS = 30;

export function assertIsoDate(value: string, label: string) {
  if (!DATE_PATTERN.test(value)) {
    throw new ConvexError(`${label} must use YYYY-MM-DD`);
  }

  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new ConvexError(`${label} is not a valid date`);
  }
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
) {
  return startA <= endB && startB <= endA;
}

export function inclusiveDayCount(startDate: string, endDate: string) {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000) + 1;
}

export function assertLoanDates(startDate: string, endDate: string) {
  assertIsoDate(startDate, "Start date");
  assertIsoDate(endDate, "End date");

  if (startDate > endDate) {
    throw new ConvexError("Start date must be on or before end date");
  }

  if (inclusiveDayCount(startDate, endDate) > MAX_LOAN_DAYS) {
    throw new ConvexError("Loans cannot last more than 30 days");
  }

  const today = new Date().toISOString().slice(0, 10);
  if (startDate < today) {
    throw new ConvexError("Start date cannot be in the past");
  }
}

export function assertToday(today: string) {
  assertIsoDate(today, "Today");
}

export function utcToday() {
  return new Date().toISOString().slice(0, 10);
}
