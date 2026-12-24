export const FUTURE_TOLERANCE_MS = 5 * 60_000; // orario nel futuro tollerato: 5 minuti

export type TimestampProblem =
  | 'bad-timestamp'
  | 'timestamp-in-future'
  | 'timestamp-before-account';

export function checkTimestamp(when: number, anchor: number, now: number): TimestampProblem | null {
  if (Number.isNaN(when)) return 'bad-timestamp';
  if (when > now + FUTURE_TOLERANCE_MS) return 'timestamp-in-future';
  if (when < anchor) return 'timestamp-before-account';
  return null;
}
