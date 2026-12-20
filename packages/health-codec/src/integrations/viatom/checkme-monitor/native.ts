import {createSource}from"../../../core/index.js";
import {createCheckme43Stream}from"../checkme/stream-native.js";
import { ViatomError, viatomGatt } from "../types.js";
import {
  monitorPolicy,
  decodeViatomCheckmeMonitor,
} from "./codec.js";
import type {
  ViatomCheckmeMonitorOptions,
  ViatomCheckmeMonitorConnection,
} from "./types.js";
export const viatomCheckmeMonitorGatt = viatomGatt.oxy;
/** Private common-factory snapshot. No serial/INFO semantics exist in the established stream. */
export function snapshotCheckmeMonitor(input: ViatomCheckmeMonitorOptions) {
  const p = monitorPolicy(input);
  if (
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    !["passive", "request-byte01"].includes(input.startup)
  )
    throw new ViatomError("input");
  return {
    ...input,
    ...p,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}

/** Monitor-only optional01 write policy over the shared bounded mixed-signal acquisition engine. */
export function createViatomCheckmeMonitor(input:ViatomCheckmeMonitorOptions):ViatomCheckmeMonitorConnection{
  const o=snapshotCheckmeMonitor(input);
  return createCheckme43Stream({...o,sampleRateHz:25},"checkme-monitor-live",raw=>decodeViatomCheckmeMonitor(raw,o));
}
