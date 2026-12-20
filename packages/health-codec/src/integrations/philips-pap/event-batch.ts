import type { HealthEvent } from "../../api/types.js";
import type { PhilipsPrs1Chunk } from "./types.js";
import type {
  PhilipsTimestampedEventProfile,
  PhilipsEventReading,
  PhilipsTimestampedEventRecord,
  PhilipsEventBatch,
} from "./event-types.js";

/** One authoritative native-record -> HealthEvent projection for F0/F5/F3V6. No value expansion,synthetic codes or duplicate interval events. */
export function createPrs1EventBatch<P extends PhilipsTimestampedEventProfile>(
  profile: P,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
) {
  const records: PhilipsTimestampedEventRecord<P>[] = [],
    events: HealthEvent[] = [],
    unprojected: number[] = [];
  const clockId = prs1EventClockId(chunk, source);
  return {
    add(record: PhilipsTimestampedEventRecord<P>) {
      records.push(record);
      const onset = record.timing.onsetSeconds;
      if (onset === null) unprojected.push(record.index);
      else
        events.push(
          Object.freeze({
            clock: Object.freeze({
              kind: "device",
              value: onset,
              unit: "s",
              clockId,
            }),
            code: Object.freeze({
              system: `Philips-PRS1-${profile}-record`,
              value: record.code,
            }),
            channel: record.index,
          }),
        );
    },
    finish(
      sum: number,
      resolved: boolean,
      barriers: number[],
    ): PhilipsEventBatch<P> {
      return Object.freeze({
        kind: "philips-prs1-events",
        profile,
        records: Object.freeze(records),
        events: Object.freeze(events),
        unprojectedRecordIndices: Object.freeze(unprojected),
        timeline: Object.freeze({
          clockId,
          originRawSeconds: chunk.header.timestampSeconds,
          knownDeltaSumSeconds: sum,
          relativeOffsetsComplete: resolved,
          timingBarrierIndices: Object.freeze(barriers),
          verifiedSessionDurationSeconds: null,
        }),
      }) as unknown as PhilipsEventBatch<P>;
    },
  };
}

export function prs1EventClockId(
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
) {
  return `philips-prs1-chunk-seconds:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, chunk.index, chunk.header.sessionId, chunk.header.timestampSeconds])}`;
}
/** One exact100ms conversion/end-relative onset for ASV and ventilator timed breaths. */
export function prs1TimedBreath(
  digital: number,
  reportRelativeSeconds: number | null,
) {
  const durationMilliseconds = digital * 100,
    durationSeconds = durationMilliseconds / 1000;
  return {
    value: {
      kind: "timed-breath" as const,
      durationDigital: digital,
      durationGain: 0.1 as const,
      durationSeconds,
      durationMilliseconds,
    },
    durationSeconds,
    onsetSeconds:
      reportRelativeSeconds === null
        ? null
        : (reportRelativeSeconds * 1000 - durationMilliseconds) / 1000,
  };
}
