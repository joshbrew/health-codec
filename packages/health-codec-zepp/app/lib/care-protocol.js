export const careTodayMethod = 'HEALTH_CODEC_CARE_TODAY';
export const careActionMethod = 'HEALTH_CODEC_CARE_ACTION';
export const careTickMethod = 'HEALTH_CODEC_CARE_TICK';
export const careViewMethod = 'HEALTH_CODEC_CARE_VIEW';
export const careReceiptMethod = 'HEALTH_CODEC_CARE_RECEIPT';
export function validCareAction(value) {
  if (!value || !/^[A-Za-z0-9_-]{8,128}$/.test(value.id) || !Number.isSafeInteger(value.createdAt) || !value.command || JSON.stringify(value).length > 4096) return false;
  const c = value.command;
  return c.kind === 'task-done' && typeof c.taskPid === 'string' && /^[a-f0-9]{64}$/.test(c.planHash) ||
    c.kind === 'task-snooze' && typeof c.taskPid === 'string' && /^[a-f0-9]{64}$/.test(c.planHash) && [15, 30, 60].includes(c.minutes) ||
    c.kind === 'message-read' && typeof c.messagePid === 'string' ||
    c.kind === 'concern' && typeof c.wearerPid === 'string' && typeof c.title === 'string' && typeof c.note === 'string' && c.severity === 'needs_review';
}
export function validCareView(v) {
  return !!v && v.version === 1 && typeof v.wearerPid === 'string' && typeof v.wearer === 'string' && Number.isFinite(Date.parse(v.updatedAt)) &&
    Number.isFinite(v.points) && Number.isFinite(v.pendingPoints) && Array.isArray(v.tasks) && v.tasks.length <= 12 && Array.isArray(v.messages) && v.messages.length <= 8 &&
    Array.isArray(v.concerns) && v.concerns.length <= 8 && JSON.stringify(v).length <= 24000 &&
    v.tasks.every(t => typeof t.id === 'string' && typeof t.title === 'string' && typeof t.dueAt === 'string' && /^[a-f0-9]{64}$/.test(t.planHash) && typeof t.quickDone === 'boolean') &&
    v.messages.every(m => typeof m.id === 'string' && typeof m.title === 'string' && typeof m.body === 'string');
}
