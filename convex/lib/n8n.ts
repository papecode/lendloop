export const loanNoticeEvent = [
  "requested",
  "approved",
  "declined",
  "returned",
  "auto_declined",
] as const;

export type LoanNoticeEvent = (typeof loanNoticeEvent)[number];

export function notificationEventId(
  loanId: string,
  event: LoanNoticeEvent,
  status: string,
) {
  return `${loanId}:${event}:${status}`;
}

export function reminderEventId(loanId: string, reminderDate: string) {
  return `${loanId}:reminder:${reminderDate}`;
}

export function isLoanNoticeEvent(value: string): value is LoanNoticeEvent {
  return (loanNoticeEvent as readonly string[]).includes(value);
}
