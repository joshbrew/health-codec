// src/api/local-utils.ts
var allocationBytes = (buffers, overhead = 1024) => [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);

// src/api/local-serial.ts
import { callbackDevice } from "./callback.js";
import { connectSerial } from "../local/serial.js";
function serialDevice(metrics, bounds = {}) {
  if (!Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length)
    throw new TypeError("Declare unique serial metric labels");
  const routes = Object.fromEntries(
    metrics.map((metric) => [metric, { select: (block) => block }])
  );
  return callbackDevice({
    id: "threaded-serial",
    transport: "serial",
    ...bounds,
    connect: (input, events, signal) => connectSerial({
      ...input,
      signal,
      onBlock: events.push,
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    retainedBytes: (block) => allocationBytes(block.channels.map((c) => c.values.buffer)),
    routes
  });
}
export {
  serialDevice
};
