import { isIP } from "node:net";
import { openTcpPort } from "../../transports/network/tcp-port.mjs";
import {
  openNeuroelectricsTcp,
  neuroelectricsTcpSourceDevice,
  validateNeuroelectricsTcpLayout,
  NeuroelectricsTcpError as E,
} from "health-codec/local/neuroelectrics/tcp";
function pin(input) {
  if (
    !input ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const allowed = [
    "host",
    "port",
    "source",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "maxBufferedBytes",
    "batchSamples",
    "markerWrites",
  ];
  const o = {};
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (!allowed.includes(k) || !("value" in d) || !d.enumerable)
      throw new E("input");
    o[k] = d.value;
  }
  if (
    typeof o.host !== "string" ||
    !isIP(o.host) ||
    !Number.isInteger(o.port) ||
    o.port < 1 ||
    o.port > 65535
  )
    throw new E("input");
  const keys = ["targetUserId", "connectionId", "deviceId", "transport"],
    source = {};
  if (
    !o.source ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(o.source))
  )
    throw new E("input");
  for (const k of Reflect.ownKeys(o.source)) {
    const d = Object.getOwnPropertyDescriptor(o.source, k);
    if (!keys.includes(k) || !("value" in d) || !d.enumerable)
      throw new E("input");
    source[k] = d.value;
  }
  for (const k of keys)
    if (
      typeof source[k] !== "string" ||
      !source[k].trim() ||
      source[k].length > 256 ||
      /[\x00-\x1f\x7f]/.test(source[k])
    )
      throw new E("input");
  o.source = Object.freeze(source);
  return o;
}
/** Explicit native socket only; decode in your acquisition worker to keep work off the browser/UI thread. */
export function createNeuroelectricsTcp(layout, input) {
  const selected = validateNeuroelectricsTcpLayout(layout),
    o = pin(input);
  const { host, port, maxBufferedBytes, ...core } = o;
  return openNeuroelectricsTcp(selected, {
    ...core,
    openPort: (signal) =>
      openTcpPort({
        host,
        port,
        maxBufferedBytes,
        signal,
        maxPacketBytes: o.maxChunkBytes,
        timeoutMs: o.timeoutMs,
        closeTimeoutMs: o.closeTimeoutMs,
      }),
  });
}
/** Inert registration. Host fixes endpoint/layout/identity; remote setup accepts an empty object only. */
export function neuroelectricsTcpDevice(layout, input) {
  const selected = validateNeuroelectricsTcpLayout(layout),
    o = pin(input);
  return neuroelectricsTcpSourceDevice(selected, {
    connect: (setup, signal) => {
      if (
        !setup ||
        typeof setup !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(setup)) ||
        Reflect.ownKeys(setup).length
      )
        throw new E("input");
      if (o.signal?.aborted) throw new E("aborted");
      const combined = o.signal ? AbortSignal.any([o.signal, signal]) : signal;
      return createNeuroelectricsTcp(selected, { ...o, signal: combined });
    },
  });
}
