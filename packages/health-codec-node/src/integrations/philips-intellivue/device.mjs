import {
  intellivueDevice,
  openIntellivueSession,
  IntellivueError,
} from "health-codec/clinical/intellivue";
import { openSelectedUdpDuplex } from "../../transports/network/udp.mjs";
function data(input, keys) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new IntellivueError("input");
  const out = {};
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new IntellivueError("input");
    if (d.value !== undefined) out[key] = d.value;
  }
  return out;
}
function snapshot(input) {
  const o = data(input, [
    "mode",
    "source",
    "association",
    "polls",
    "resultClock",
    "timeoutMs",
    "closeTimeoutMs",
    "replyTimeoutMs",
    "maxItems",
    "maxFramesPerReply",
    "maxReplyBytes",
    "maxRequests",
    "udp",
  ]);
  o.source = data(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  o.association = data(o.association, [
    "profile",
    "minPollPeriodTicks125us",
    "receiveMtu",
    "transmitMtu",
    "extension",
  ]);
  if (o.association.extension !== undefined)
    o.association.extension = data(o.association.extension, [
      "numericPeriod",
      "waveforms",
      "enumerations",
      "dynamicModalities",
    ]);
  o.resultClock = data(o.resultClock, ["kind", "nowTicks125us"]);
  if (!Array.isArray(o.polls) || !o.polls.length || o.polls.length > 8)
    throw new IntellivueError("input");
  const original = o.polls;
  o.polls = [];
  for (let i = 0; i < original.length; i++) {
    const d = Object.getOwnPropertyDescriptor(original, String(i));
    if (!d || !("value" in d)) throw new IntellivueError("input");
    o.polls.push(
      data(d.value, [
        "kind",
        "objectType",
        "attributeGroup",
        "intervalMs",
        "activePeriodTicks125us",
        "maximumObjects",
      ]),
    );
  }
  for (const key of Reflect.ownKeys(original))
    if (
      key !== "length" &&
      (typeof key !== "string" ||
        !/^(0|[1-9][0-9]*)$/.test(key) ||
        Number(key) >= original.length)
    )
      throw new IntellivueError("input");
  o.udp = data(o.udp, [
    "localAddress",
    "localPort",
    "remote",
    "timeoutMs",
    "closeTimeoutMs",
    "maxDatagramBytes",
    "maxBufferedBytes",
    "maxBufferedDatagrams",
    "readTimeoutMs",
  ]);
  o.udp.remote = data(o.udp.remote, ["address", "port"]);
  return o;
}
/** Host-pinned UDP/device workflow. start({}) associates and confirms MDS;reads pull native observations with bounded protocol maintenance. */
export function intellivueUdpDevice(mapping, input) {
  const o = snapshot(input);
  let udp;
  const { udp: selected, ...options } = o;
  const definition = intellivueDevice(mapping, {
    transport: "intellivue-udp",
    connect: async (setup, signal) => {
      const request = data(setup, []);
      void request;
      return openIntellivueSession({
        ...options,
        peer: selected.remote,
        signal,
        openDatagrams: (life) => {
          udp = openSelectedUdpDuplex(
            {
              readTimeoutMs: null,
              maxDatagramBytes: 1380,
              ...selected,
              signal: life,
            },
            IntellivueError,
          );
          return udp;
        },
      });
    },
  });
  return Object.freeze({
    ...definition,
    api: Object.freeze({
      ...definition.api,
      get lastCloseResult() {
        return definition.api.lastCloseResult;
      },
      udp() {
        if (!udp) throw new IntellivueError("closed");
        return Object.freeze({
          closed: udp.closed,
          address: udp.closed ? undefined : Object.freeze(udp.address()),
          stats: Object.freeze(udp.stats()),
        });
      },
    }),
  });
}
