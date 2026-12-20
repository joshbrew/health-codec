import type { DriveRequestHandler } from './google-drive.mjs';
export interface CalendarReminder { readonly method: 'popup' | 'email'; readonly minutes: number }
/** One owner's reminder. No attendee invitations or arbitrary recipient email addresses. */
export interface CalendarNotice {
  /** Stable business key, 1–128 letters, digits, underscores or hyphens. Retries update one Google event. */
  readonly id: string;
  readonly title: string;
  readonly detail?: string;
  /** ISO date-time; defaults to two minutes after first enqueue, retained on identical retries. */
  readonly startsAt?: string;
  readonly endsAt?: string;
  readonly expiresAt?: string;
  readonly timezone?: string;
  /** Up to five overrides, 0–40320 minutes. Defaults to popup and email at event time. */
  readonly reminders?: readonly CalendarReminder[];
  readonly url?: string;
}
export type CalendarNoticeState = 'queued' | 'scheduled' | 'cancelled' | 'acknowledged' | 'expired' | 'withheld';
export type CalendarNoticeAction = 'upsert' | 'cancel' | 'acknowledge';
export interface CalendarAuthorization { readonly principal: string; readonly action: CalendarNoticeAction; readonly noticeId: string; readonly ownerId: string; readonly calendarId: string }
export interface CalendarChange { readonly id: string; readonly state: CalendarNoticeState }
export interface CalendarDeliveryStatus {
  readonly pending: number; readonly scheduled: number; readonly acknowledged: number; readonly cancelled: number; readonly expired: number; readonly withheld: number;
  readonly quotaUntilMs: number; readonly errors: readonly { readonly id: string; readonly code: string }[];
}
export interface CalendarQueueState {
  readonly schema: 'health-codec.calendar.queue.v1'; readonly ownerId: string; readonly calendarId: string; readonly quotaUntilMs: number;
  readonly rows: readonly { readonly id: string; readonly principal: string; readonly spec: CalendarNotice | null; readonly action: CalendarNoticeAction; readonly state: CalendarNoticeState;
    readonly updatedAtMs: number; readonly attempts: number; readonly nextAttemptAtMs: number; readonly error: string }[];
}
export interface CalendarNoticeWriter {
  enqueue(notice: CalendarNotice, principal: string): Promise<CalendarChange>;
  /** Remove future reminders; retain the stable Google event for audit/rescheduling. */
  cancel(id: string, principal: string): Promise<CalendarChange>;
  acknowledge(id: string, principal: string): Promise<CalendarChange>;
}
export interface CalendarDelivery extends CalendarNoticeWriter {
  status(): Promise<CalendarDeliveryStatus>;
  /** Bounded provider writes. Scheduled means accepted by Google, not displayed on a phone/watch. */
  flush(maxWrites?: number): Promise<{ readonly delivered: number; readonly pending: number }>;
  /** Abort transports and fence later results. Await admitted operations before reusing the store. */
  close(): void;
}
export const calendarScopes: readonly string[];
export function createCalendarDelivery(options: {
  ownerId: string; calendarId?: string;
  store: { load(): Promise<CalendarQueueState | null>; save(value: CalendarQueueState): Promise<void> };
  getAccessToken(): Promise<string> | string;
  /** Recheck the current Drive permission ID; must equal ownerId. */
  verifyAccount(): Promise<string> | string;
  /** Rechecked before delivery, including after provider reads. Denial withholds work; explicit re-enqueue after approval resumes it. */
  authorize?(context: CalendarAuthorization): Promise<boolean> | boolean;
  request?: DriveRequestHandler; now?: () => number; signal?: AbortSignal;
}): CalendarDelivery;
