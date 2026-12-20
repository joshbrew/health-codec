import type { CareActionEnvelope, CareTodayView, careViewMethod } from './care-protocol';
export interface CarePhoneOptions {
  storage: { getItem(key: string): string | undefined | null; setItem(key: string, value: string): unknown };
  fetch(options: { url: string; method: 'POST' | 'GET'; headers: Record<string, string>; body: string; timeout: number }): Promise<{ status: number; body?: unknown; headers?: Record<string, unknown> }>;
  publish(message: { method: typeof careViewMethod; params: CareTodayView }): unknown | Promise<unknown>;
  now?: () => number;
}
export interface CarePhone {
  /** Persists before returning. Host acceptance is a separate receipt, not this synchronous phone save. */
  enqueue(action: CareActionEnvelope): void;
  /** Coalesces in-flight work; retries original IDs and pairing. */
  sync(): Promise<CareTodayView | null | undefined>;
  today(): Promise<{ view?: CareTodayView | null; cached: boolean; failedCount: number }>;
  /** Native notification display acknowledgement, separate from a wearer message-read action. */
  notified(key: string): void;
  close(): void;
}
export function createCarePhone(options: CarePhoneOptions): CarePhone;
