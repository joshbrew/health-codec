import { foregroundMetrics, phoneSnapshotLimit, updateMetrics } from './metric-catalog.js';

/** Keep one upload for small windows and split larger windows within the phone's message limit. */
export function splitLiveSnapshot(snapshot, limit = phoneSnapshotLimit) {
  if (JSON.stringify(snapshot).length <= limit) return [snapshot];
  const base = { schema: snapshot.schema, observedAt: snapshot.observedAt, capture: snapshot.capture };
  if (snapshot.device) base.device = snapshot.device;
  const passive = { ...snapshot };
  const parts = [];
  for (const key of foregroundMetrics) delete passive[key];
  const append = record => parts.push({ ...record, part: parts.length });
  const seriesFields = [
    ['heartRate', 'samples', 256],
    ['sleep', 'stages', 256],
    ...updateMetrics.map(key => [key, 'updates', 128]),
  ];
  if (JSON.stringify(passive).length > limit - 16) {
    for (const [key, field, size] of seriesFields) {
      if (!passive[key]?.[field]?.length) continue;
      const { [field]: values, ...rest } = passive[key];
      delete passive[key];
      for (let offset = 0; offset < values.length; offset += size) {
        append({ ...base, [key]: { ...(offset === 0 ? rest : {}), [field]: values.slice(offset, offset + size) } });
      }
    }
  }
  if (Object.keys(passive).length > Object.keys(base).length) append(passive);
  for (const key of foregroundMetrics) {
    const series = snapshot[key];
    if (!series) continue;
    // All values are finite numbers. 256 tuples fit the JSON message bound even at maximum number width.
    for (let offset = 0; offset < series.samples.length; offset += 256) {
      append({
        ...base,
        [key]: {
          samples: series.samples.slice(offset, offset + 256),
          dropped: offset === 0 ? series.dropped : 0,
        },
      });
    }
  }
  return parts;
}

/** Group fragments into bounded Bluetooth requests. The phone persists before acknowledging each group. */
export function groupLiveSnapshots(parts) {
  const groups = [];
  let group = [], size = 2;
  for (const part of parts) {
    const length = JSON.stringify(part).length + 1;
    if (group.length && (size + length > phoneSnapshotLimit || group.length === 32)) {
      groups.push(group);
      group = [];
      size = 2;
    }
    group.push(part);
    size += length;
  }
  if (group.length) groups.push(group);
  return groups;
}
