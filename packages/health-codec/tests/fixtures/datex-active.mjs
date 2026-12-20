import { bytePort, source, options } from "./datex-feed.mjs";
export const startup = [
  {
    kind: "physiology",
    driLevel: 9,
    recordType: 1,
    intervalSeconds: 5,
    classMask: 14,
  },
  {
    kind: "waveform",
    driLevel: 9,
    requestType: 0,
    waveformIds: [8],
    sampleRatesHz: [100],
  },
];
export const shutdown = [
  { kind: "waveform", driLevel: 9, requestType: 1, waveformIds: [0] },
  {
    kind: "physiology",
    driLevel: 9,
    recordType: 1,
    intervalSeconds: 0,
    classMask: 14,
  },
];
export function activeOptions(f, extra = {}) {
  return {
    ...options,
    mode: "active-host-reviewed-requests",
    source,
    expectedDriLevels: [10],
    expectedPlugIds: [0x8123],
    startup,
    shutdown,
    timeoutMs: 1000,
    closeTimeoutMs: 120,
    openPort: (context) => {
      f.context = context;
      return f.port;
    },
    ...extra,
  };
}
export function duplex(chunks = [], hooks = {}) {
  const f = bytePort(chunks),
    writes = [],
    events = [];
  let active = 0,
    maxWriters = 0;
  const close = f.port.close;
  f.port.close = async () => {
    events.push("close");
    return hooks.close ? hooks.close(close) : close();
  };
  f.port.write = async (bytes) => {
    active++;
    maxWriters = Math.max(active, maxWriters);
    const i = writes.length;
    writes.push(bytes.slice());
    events.push(`write:${i}`);
    try {
      if (hooks.write) await hooks.write(bytes, i);
    } finally {
      active--;
    }
  };
  return { ...f, writes, events, writeStats: () => ({ active, maxWriters }) };
}
export function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
export async function until(predicate) {
  for (let i = 0; i < 100 && !predicate(); i++)
    await new Promise((r) => setTimeout(r, 2));
  if (!predicate()) throw Error("fixture condition not reached");
}
