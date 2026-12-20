import { DriveError } from './google-drive.mjs';
import { canonicalJson, sha256 } from './data.mjs';

/** Backend adapter for the Task Manager Task/CareAlertRecord vocabulary.
 * Trusted application authentication and recipient consent are checked by authorizeRecord on every operation.
 */
export function createTaskManagerNoticeSink({ delivery, recipientUserPid, principal, authorizeRecord, timezone = 'UTC', appUrl, includeDetails = false }) {
  if (!delivery || !recipientUserPid || typeof principal !== 'string' || typeof authorizeRecord !== 'function') throw new DriveError('invalid-task-manager-notifications');
  if (appUrl && (!/^https:\/\//.test(appUrl) || new URL(appUrl).username || new URL(appUrl).password)) throw new DriveError('invalid-calendar-link');
  const idFor = async (kind, record) => kind + '_' + await sha256(canonicalJson([recipientUserPid, kind === 'task' ? record.task_pid : record.alert_pid, kind === 'task' ? '' : record.created_at]));
  const allowed = async (record, action, userPid) => {
    if (userPid !== recipientUserPid || await authorizeRecord({ principal, recipientUserPid, record, action }) !== true) throw new DriveError('notification-not-authorized');
  };
  return {
    async syncTask(task) {
      await allowed(task, 'task', task.assigned_to_user_pid);const id = await idFor('task', task);
      if (task.status !== 'pending' || task.notification_policy === 'fcm_only' || !task.due_at) return delivery.cancel(id, principal);
      const minutes = task.reminder_minutes ?? 0;
      return delivery.enqueue({ id, title: includeDetails ? task.title : 'Task Manager reminder',
        detail: includeDetails ? task.description ?? '' : 'Open Task Manager to review your scheduled item.', startsAt: task.due_at, timezone,
        reminders: [{ method: 'popup', minutes }, { method: 'email', minutes }], ...(appUrl ? { url: appUrl + (appUrl.includes('?') ? '&' : '?') + 'task=' + encodeURIComponent(task.task_pid) } : {}) }, principal);
    },
    async flag(alert) {
      await allowed(alert, 'flag', alert.user_pid);const id = await idFor('alert', alert);
      if (alert.status !== 'open') return delivery.cancel(id, principal);
      return delivery.enqueue({ id, title: includeDetails ? alert.title : 'Task Manager: review requested',
        detail: includeDetails ? alert.recommendation : 'Open Task Manager to review a message from your support team.', timezone,
        ...(appUrl ? { url: appUrl + (appUrl.includes('?') ? '&' : '?') + 'alert=' + encodeURIComponent(alert.alert_pid) } : {}) }, principal);
    },
    async acknowledgeAlert(alert) {
      await allowed(alert, 'acknowledge', alert.user_pid);return delivery.acknowledge(await idFor('alert', alert), principal);
    },
  };
}
