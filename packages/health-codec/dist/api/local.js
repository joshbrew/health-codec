// src/api/local.ts
import { callbackDevice as callbackDevice2, LocalDeviceError } from "./callback.js";
import { pullDevice } from "./pull.js";
import { heartRateDevice } from "./local-heart-rate.js";
import { serialDevice } from "./local-serial.js";

// src/integrations/banglejs/device.ts
import { callbackDevice } from "./callback.js";
import { connectBangle } from "../local/bangle/index.js";

// src/api/local-utils.ts
var allocationBytes = (buffers, overhead = 1024) => [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);

// src/integrations/banglejs/device.ts
var bangleRoute = (stream) => ({
  select: (batch) => batch.stream === stream ? batch : void 0,
  start: (connection) => connection.start([stream]),
  stop: (connection) => connection.stop()
});
function bangleDevice(bounds = {}) {
  return callbackDevice({
    id: "bangle",
    transport: "bluetooth",
    ...bounds,
    bufferWhileIdle: false,
    connect: (input, events, signal) => connectBangle({
      ...input,
      signal,
      onBatch: events.push,
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    retainedBytes: (batch) => allocationBytes([batch.timestampsMs.buffer, ...batch.channels.map((c) => c.values.buffer)]),
    routes: {
      ppg: bangleRoute("ppg"),
      heartRate: bangleRoute("heartRate"),
      accelerometer: bangleRoute("accelerometer"),
      magnetometer: bangleRoute("magnetometer"),
      pressure: bangleRoute("pressure")
    }
  });
}
export {
  LocalDeviceError,
  bangleDevice,
  callbackDevice2 as callbackDevice,
  heartRateDevice,
  pullDevice,
  serialDevice
};
