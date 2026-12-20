// src/api/local-utils.ts
var allocationBytes = (buffers, overhead = 1024) => [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);

// src/api/local-heart-rate.ts
import { callbackDevice } from "./callback.js";
import { connectHeartRate } from "../local/index.js";
function heartRateDevice(bounds = {}) {
  return callbackDevice({
    id: "ble-heart-rate",
    transport: "bluetooth",
    ...bounds,
    connect: (input, events, signal) => connectHeartRate({
      ...input,
      signal,
      onMeasurement: (reading) => {
        void events.push(reading).catch(events.fail);
      },
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    retainedBytes: (reading) => allocationBytes([reading.rrIntervalsMs.buffer]),
    routes: { heartRate: { select: (reading) => reading } }
  });
}
export {
  heartRateDevice
};
