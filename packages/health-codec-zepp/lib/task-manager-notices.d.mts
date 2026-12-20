import type { CalendarNoticeWriter, CalendarChange } from './calendar-delivery.mjs';
/** Structural subset of Task Manager's Task; additional native fields remain available in the caller. */
export interface NoticeTask {
  readonly task_pid: string; readonly assigned_to_user_pid: string; readonly title: string;
  readonly description?: string | null; readonly status: string; readonly due_at?: string | null;
  readonly notification_policy?: string | null; readonly reminder_minutes?: number | null;
}
export interface NoticeCareAlert {
  readonly alert_pid: string; readonly user_pid: string; readonly created_at: string;
  readonly title: string; readonly recommendation: string; readonly status: string;
}
export function createTaskManagerNoticeSink(options: {
  delivery: CalendarNoticeWriter; recipientUserPid: string; principal: string;
  /** Validate current reviewer role, record ownership, notification consent and recipient binding on every action. */
  authorizeRecord(context: { readonly principal: string; readonly recipientUserPid: string; readonly record: NoticeTask | NoticeCareAlert; readonly action: 'task' | 'flag' | 'acknowledge' }): Promise<boolean> | boolean;
  timezone?: string; appUrl?: string;
  /** Default false: Calendar contains generic reminder text, with no sensor/medical details. */
  includeDetails?: boolean;
}): { syncTask(task: NoticeTask): Promise<CalendarChange>; flag(alert: NoticeCareAlert): Promise<CalendarChange>; acknowledgeAlert(alert: NoticeCareAlert): Promise<CalendarChange> };
