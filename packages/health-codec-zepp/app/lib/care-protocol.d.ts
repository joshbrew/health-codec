export const careTodayMethod: 'HEALTH_CODEC_CARE_TODAY';
export const careActionMethod: 'HEALTH_CODEC_CARE_ACTION';
export const careTickMethod: 'HEALTH_CODEC_CARE_TICK';
export const careViewMethod: 'HEALTH_CODEC_CARE_VIEW';
export const careReceiptMethod: 'HEALTH_CODEC_CARE_RECEIPT';
export interface CareTodayView {
  version: 1; revision?: number; wearerPid: string; wearer: string; updatedAt: string; points: number; pendingPoints: number;
  tasks: { id: string; title: string; dueAt: string; remindAt?: string; remind?: boolean; points: number; planHash: string; quickDone: boolean }[];
  messages: { id: string; title: string; body: string }[];
  concerns: { id: string; title: string; severity: string; acknowledged: boolean }[];
  /** Phone-confirmed native notifications; this is not a wearer read receipt. */
  notifiedKeys?: string[];
}
export interface CareActionEnvelope {
  id: string; createdAt: number;
  command: { kind: 'task-done'; taskPid: string; planHash: string } |
    { kind: 'task-snooze'; taskPid: string; planHash: string; minutes: 15 | 30 | 60 } |
    { kind: 'message-read'; messagePid: string } |
    { kind: 'concern'; wearerPid: string; title: string; note: string; severity: 'needs_review' };
}
export function validCareAction(value: unknown): value is CareActionEnvelope;
export function validCareView(value: unknown): value is CareTodayView;
