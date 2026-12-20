import type {
  HealthClock,
  HealthEvent,
  HealthEventBatch,
} from "../../api/types.js";
import type { GazepointBatch } from "./types.js";
/** The existing application event model, not a new Gazepoint event format.
 * CAL has no native timestamp: its clock is received-message order, never the previous gaze time or host UTC.
 * USER uses its own REC tick/time when present. Calibration/quality/native attributes remain under raw.
 * Live streams have no checked EOF, so done is always false; transport close is explicit.
 */
export function gazepointEvents(
  batch: GazepointBatch,
): HealthEventBatch<GazepointBatch> {
  const m = batch.message,
    events: HealthEvent[] = [],
    scope = JSON.stringify([batch.source.connectionId, batch.source.deviceId]);
  const order: HealthClock = {
    kind: "sample",
    index: batch.receivedMessageIndex,
    clockId: scope + ":received-message-order",
  };
  if (m.tag === "CAL")
    events.push({
      clock: order,
      code: { system: "gazepoint:open-gaze:calibration", value: m.data.ID },
    });
  else if (m.tag === "UPDATE")
    events.push({
      clock: order,
      code: {
        system: "gazepoint:open-gaze:tracker",
        value: "active-tracker-update",
      },
      channel: m.data.ACTIVE_ID,
    });
  else if (m.tag === "REC" && m.data.USER !== undefined) {
    const clock: HealthClock =
      m.data.TIME_TICK !== undefined
        ? {
            kind: "device",
            value: m.data.TIME_TICK,
            unit: "cpu-tick",
            clockId: scope + ":cpu-ticks",
          }
        : m.data.TIME !== undefined
          ? {
              kind: "device",
              value: m.data.TIME,
              unit: "s",
              clockId: scope + ":initialization-or-calibration",
            }
          : order;
    events.push({
      clock,
      code: { system: "gazepoint:open-gaze:user", value: m.data.USER },
    });
  }
  return { data: { events }, raw: [batch], done: false };
}
