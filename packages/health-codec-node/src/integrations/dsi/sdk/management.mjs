import { readFileSync } from "node:fs";
import { createSource } from "health-codec";
import {
  validateDsiSdkMetadata,
  snapshotDsiSdkText,
} from "health-codec/local/dsi/sdk";
import {
  nativeObject as object,
  nativeInteger as integer,
  nativeList as list,
} from "../../../transports/process/native-validation.mjs";
import { coordinateNativeRequests } from "../../../transports/process/native-requests.mjs";
import { openDsiOwner } from "./owner.mjs";
import { nativeStatus } from "./client.mjs";
import {
  DsiSdkNativeError as E,
  pinDsiRuntimeOptions,
  validateDsiRuntimeReport,
} from "./runtime.mjs";
const base = [
  "pythonExecutable",
  "libraryPath",
  "librarySha256",
  "expectedApiVersion",
  "bridgePath",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
];
const whole = (v, min = 0, max = 2147483647) => integer(v, min, max, E),
  signed = (v) => whole(v, -2147483648, 2147483647),
  bool = (v) => {
    if (typeof v !== "boolean") throw new E("input");
    return v;
  };
const number = (v, min = -1000000, max = 1000000) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new E("input");
  return v;
};
const ascii = (v, empty = false) => {
  if (
    typeof v !== "string" ||
    v.length > 256 ||
    v.length < (empty ? 0 : 1) ||
    /[^\x20-\x7e]/.test(v)
  )
    throw new E("input");
  return v;
};
const u64 = (v) => {
  if (typeof v !== "bigint" || v < 0n || v > 18446744073709551615n)
    throw new E("format");
  return v;
};
const listIds = (v, max = 256) => {
  const ids = list(v, 0, max, E).map((v) => whole(v, 0, 255));
  if (new Set(ids).size !== ids.length) throw new E("input");
  return ids;
};
const rules = {
  pump: { seconds: (v) => number(v, 0, 5) },
  getImpedance: { sourceIndices: (v) => (v === null ? null : listIds(v)) },
  getBattery: {
    batteryIndices: (v) => {
      const ids = list(v, 0, 16, E).map(signed);
      if (new Set(ids).size !== ids.length) throw new E("input");
      return ids;
    },
  },
  readAlarm: { remove: bool },
  getSourceNames: { selection: (v) => whole(v, 0, 65535) },
  setMontage: {
    montage: ascii,
    reference: (v) => ascii(v, true),
    autoswap: bool,
  },
  addMontageSource: { sourceIndex: (v) => whole(v, 0, 255) },
  addMontageExpression: { expression: ascii, autoswap: bool },
  setDefaultReference: { expression: (v) => ascii(v, true), autoswap: bool },
  setTraditionalReference: { autoswap: bool },
  useNamingScheme: { scheme: ascii },
  renameSource: { from: ascii, to: ascii },
  addSourceAliases: { aliases: ascii },
  setChannelName: {
    channelIndex: (v) => whole(v, 0, 255),
    name: (v) => ascii(v, true),
  },
  setSourceName: {
    sourceIndex: (v) => whole(v, 0, 255),
    name: (v) => ascii(v, true),
  },
  setVerbosity: { level: signed },
  setBufferDurations: {
    signalSeconds: (v) => number(v, 0.001, 60),
    impedanceSeconds: (v) => number(v, 0.001, 60),
  },
  configureBatch: {
    sampleCount: (v) => whole(v, 1, 4096),
    targetDelaySeconds: (v) => number(v, 0, 5),
  },
  configureBufferingController: {
    secondsBetweenUpdates: (v) => number(v, 0.001, 60),
    smoothing: number,
    P: number,
    I: number,
    D: number,
  },
  readBufferedChannel: {
    channelIndex: (v) => whole(v, 0, 255),
    maxSamples: (v) => whole(v, 1, 4096),
  },
  flushChannelBuffer: { channelIndex: (v) => whole(v, 0, 255) },
  readMessages: { maxRecords: (v) => whole(v, 1, 256) },
};
function pack(name, v) {
  const r = rules[name] ?? {},
    o = object(v, Object.keys(r), E);
  if (Object.keys(o).length !== Object.keys(r).length) throw new E("input");
  return Object.fromEntries(
    Object.entries(r).map(([k, check]) => [k, check(o[k])]),
  );
}
const equal = (a, b) =>
  Object.is(a, b) ||
  (a &&
    b &&
    typeof a === "object" &&
    typeof b === "object" &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && equal(a[k], b[k])));
let schema;
const declarations = () =>
  (schema ??= JSON.parse(
    readFileSync(new URL("./abi.json", import.meta.url), "utf8"),
  ));
export const dsiSdkSourceSelections = Object.freeze({
  activeSensors: 1,
  ignoredSensors: 2,
  unconnectedSensors: 4,
  reference: 8,
  triggers: 16,
  clocks: 32,
  commonModeSignal: 64,
  nullSignal: 128,
  triggerBits: 256,
  connectedSensors: 3,
  allSensors: 7,
  default: 23,
  everything: 65535,
});
function options(input) {
  const v = object(
      input,
      [
        ...base,
        "source",
        "port",
        "expectedSerial",
        "leaseMs",
        "maxLogRecords",
        "maxLogBytes",
      ],
      E,
    ),
    o = {
      ...v,
      ...pinDsiRuntimeOptions(
        Object.fromEntries(Object.entries(v).filter(([k]) => base.includes(k))),
      ),
    };
  if (o.expectedApiVersion !== "1.13.1") throw new E("backend-version");
  ascii(o.port);
  whole(o.expectedSerial, 0, 4294967295);
  o.leaseMs = whole(o.leaseMs ?? 30000, 1000, 60000);
  o.maxLogRecords = whole(o.maxLogRecords ?? 128, 1, 256);
  o.maxLogBytes = whole(o.maxLogBytes ?? 262144, 4096, 1048576);
  const s = object(
    o.source,
    ["targetUserId", "connectionId", "deviceId", "transport"],
    E,
  );
  if (Object.keys(s).length !== 4) throw new E("input");
  for (const v of Object.values(s))
    if (
      typeof v !== "string" ||
      !v.length ||
      v.length > 256 ||
      /[\x00-\x1f\x7f]/.test(v)
    )
      throw new E("input");
  o.source = createSource(s);
  return Object.freeze(o);
}
/** Explicit idle owner;no montage,buffer,clock,reset,impedance or acquisition write at readiness. */
export function openDsiSdk(input) {
  const o = options(input);
  if (o.signal?.aborted) throw new E("aborted");
  const pipe = openDsiOwner(o),
    c = coordinateNativeRequests(pipe, E);
  const {
    pythonExecutable,
    bridgePath,
    signal,
    timeoutMs,
    closeTimeoutMs,
    ...args
  } = o;
  let metadata, runtime, closing;
  const observed = (v) => {
    const m = validateDsiSdkMetadata(v, o.source);
    if (m.serialNumber !== o.expectedSerial) throw new E("ownership");
    metadata = m;
    return m;
  };
  const ready = c.initialize("manage", args, (v) => {
    const r = object(
        v,
        [
          "runtime",
          "metadata",
          "boundAcquisitionExports",
          "boundManagementExports",
        ],
        E,
      ),
      d = declarations();
    runtime = validateDsiRuntimeReport(r.runtime, o);
    for (const [key, spec] of [
      ["boundAcquisitionExports", d.acquisitionFunctions],
      ["boundManagementExports", d.managementFunctions],
    ]) {
      const names = list(
        r[key],
        Object.keys(spec).length,
        Object.keys(spec).length,
        E,
      );
      if (
        new Set(names).size !== names.length ||
        names.some((n) => !Object.hasOwn(spec, n))
      )
        throw new E("backend-version");
    }
    return { metadata: observed(r.metadata) };
  });
  const request = (name, args = {}, check = (v) => v) => {
    const requested = pack(name, args);
    return c.request(name, (v) => check(v, requested), requested);
  };
  const write = (name, a = {}, refresh = false) => {
    const requested = pack(name, a);
    return c.request(
      name,
      (v) => {
        const r = object(
          v,
          [
            "nativeReturned",
            "requested",
            "nativeResult",
            ...(refresh ? ["observed"] : []),
          ],
          E,
        );
        if (
          r.nativeReturned !== true ||
          !equal(pack(name, r.requested), requested)
        )
          throw new E("format");
        if (name === "setTraditionalReference")
          r.nativeResult = snapshotDsiSdkText(r.nativeResult, 1024);
        else if (["renameSource", "addSourceAliases"].includes(name))
          signed(r.nativeResult);
        else if (r.nativeResult !== null) throw new E("format");
        if (refresh) r.observed = observed(r.observed);
        return r;
      },
      requested,
    );
  };
  const logBatch = (v) => {
    const r = object(
      v,
      [
        "source",
        "records",
        "bufferedRecords",
        "bufferedBytes",
        "capacityRecords",
        "capacityBytes",
        "observedMessages",
        "droppedMessages",
        "oversizedMessages",
        "copyErrors",
      ],
      E,
    );
    const s = object(
      r.source,
      ["targetUserId", "connectionId", "deviceId", "transport"],
      E,
    );
    if (
      !equal(s, o.source) ||
      r.capacityRecords !== o.maxLogRecords ||
      r.capacityBytes !== o.maxLogBytes
    )
      throw new E("ownership");
    whole(r.bufferedRecords, 0, o.maxLogRecords);
    whole(r.bufferedBytes, 0, o.maxLogBytes);
    for (const k of [
      "observedMessages",
      "droppedMessages",
      "oversizedMessages",
      "copyErrors",
    ])
      u64(r[k]);
    if (
      r.droppedMessages > r.observedMessages ||
      r.oversizedMessages + r.copyErrors > r.droppedMessages
    )
      throw new E("format");
    let previous = 0n,
      bytes = 0;
    const records = list(r.records, 0, o.maxLogRecords, E).map((v) => {
      const x = object(
        v,
        ["sequence", "receivedTimeNs", "level", "message"],
        E,
      );
      u64(x.sequence);
      u64(x.receivedTimeNs);
      signed(x.level);
      if (x.sequence <= previous || x.sequence > r.observedMessages)
        throw new E("sequence");
      previous = x.sequence;
      const message = snapshotDsiSdkText(x.message);
      bytes += message.bytes?.byteLength ?? 0;
      return { ...x, message };
    });
    if (
      bytes + r.bufferedBytes > o.maxLogBytes ||
      records.length + r.bufferedRecords > o.maxLogRecords
    )
      throw new E("capacity");
    return { ...r, source: o.source, records };
  };
  const own = () => {
    if (!metadata || c.closed) throw new E("closed");
    return metadata;
  };
  const result = {
    ready,
    get closed() {
      return c.closed;
    },
    get lastFailure() {
      return c.lastFailure;
    },
    source: o.source,
    metadata: () => structuredClone(own()),
    runtime: () => {
      own();
      return structuredClone(runtime);
    },
    stats: () => c.stats(),
    getConfiguration: () => request("getConfiguration", {}, observed),
    getStatus: () => c.request("getStatus", (v) => nativeStatus(v, metadata)),
    pump: (seconds) => write("pump", { seconds }),
    getImpedance: (sourceIndices) =>
      request(
        "getImpedance",
        { sourceIndices: sourceIndices ?? null },
        (v, a) => {
          const r = object(
            v,
            ["source", "driverMode", "sources", "commonModeFault"],
            E,
          );
          if (!equal(r.source, o.source)) throw new E("ownership");
          signed(r.driverMode);
          const seen = new Set();
          const sources = list(r.sources, 0, 256, E).map((v) => {
            const x = object(v, ["sourceIndex", "source", "value", "unit"], E);
            whole(x.sourceIndex, 0, 255);
            if (
              seen.has(x.sourceIndex) ||
              !metadata.sources[x.sourceIndex] ||
              typeof x.value !== "number" ||
              x.unit !== "device-native"
            )
              throw new E("format");
            seen.add(x.sourceIndex);
            const native = metadata.sources[x.sourceIndex];
            if (!equal(x.source, native)) throw new E("metadata");
            return { ...x, source: native };
          });
          const ids =
            a.sourceIndices ??
            metadata.sources
              .filter((s) => s.isReferentialEeg !== 0)
              .map((s) => s.sourceIndex);
          if (
            !equal(
              sources.map((s) => s.sourceIndex),
              ids,
            )
          )
            throw new E("format");
          const cmf = object(r.commonModeFault, ["value", "unit"], E);
          if (typeof cmf.value !== "number" || cmf.unit !== "device-native")
            throw new E("format");
          return { ...r, sources, commonModeFault: cmf };
        },
      ),
    getBattery: (batteryIndices) =>
      request("getBattery", { batteryIndices }, (v, a) => {
        const r = object(v, ["levels", "text", "bluetoothInitialized"], E);
        signed(r.bluetoothInitialized);
        const levels = list(r.levels, 0, 16, E).map((v) => {
          const x = object(v, ["batteryIndex", "value", "unit"], E);
          signed(x.batteryIndex);
          if (typeof x.value !== "number" || x.unit !== "device-native")
            throw new E("format");
          return x;
        });
        if (
          !equal(
            levels.map((x) => x.batteryIndex),
            a.batteryIndices,
          )
        )
          throw new E("format");
        return { ...r, levels, text: snapshotDsiSdkText(r.text, 1024) };
      }),
    getAlarms: () =>
      request("getAlarms", {}, (v) => {
        const r = object(v, ["count"], E);
        u64(r.count);
        return r;
      }),
    readAlarm: (a) =>
      request("readAlarm", a, (v, a) => {
        const r = object(
          v,
          ["countBefore", "value", "removedRequested", "countAfter"],
          E,
        );
        u64(r.countBefore);
        u64(r.countAfter);
        if (
          r.removedRequested !== a.remove ||
          (r.countBefore === 0n ? r.value !== null : !Number.isInteger(r.value))
        )
          throw new E("format");
        if (r.value !== null) signed(r.value);
        return r;
      }),
    getSourceNames: (selection) =>
      request("getSourceNames", { selection }, (v) =>
        snapshotDsiSdkText(v, 16384),
      ),
    getSignals: () =>
      request("getSignals", {}, (v) => {
        const r = object(v, ["source", "channels", "sources", "unit"], E);
        if (!equal(r.source, o.source) || r.unit !== "device-native")
          throw new E("format");
        r.channels = list(
          r.channels,
          metadata.channels.length,
          metadata.channels.length,
          E,
        ).map((v, i) => {
          const x = object(
            v,
            ["channelIndex", "value", "calculatedRawValue"],
            E,
          );
          if (
            x.channelIndex !== i ||
            typeof x.value !== "number" ||
            typeof x.calculatedRawValue !== "number"
          )
            throw new E("format");
          return x;
        });
        r.sources = list(
          r.sources,
          metadata.sources.length,
          metadata.sources.length,
          E,
        ).map((v, i) => {
          const x = object(v, ["sourceIndex", "value"], E);
          if (x.sourceIndex !== i || typeof x.value !== "number")
            throw new E("format");
          return x;
        });
        return r;
      }),
    readBufferedChannel: (a) =>
      request("readBufferedChannel", a, (v, a) => {
        const r = object(
          v,
          [
            "channelIndex",
            "samples",
            "countBefore",
            "countAfter",
            "capacity",
            "overflowed",
            "unit",
            "clock",
          ],
          E,
        );
        if (
          r.channelIndex !== a.channelIndex ||
          r.unit !== "device-native" ||
          r.clock !== null
        )
          throw new E("format");
        for (const k of ["countBefore", "countAfter", "capacity", "overflowed"])
          u64(r[k]);
        if (
          !ArrayBuffer.isView(r.samples) ||
          Object.getPrototypeOf(r.samples) !== Float64Array.prototype ||
          !(r.samples.buffer instanceof ArrayBuffer) ||
          r.samples.buffer.byteLength > 32768 ||
          r.samples.length !==
            Number(
              r.countBefore < BigInt(a.maxSamples)
                ? r.countBefore
                : BigInt(a.maxSamples),
            )
        )
          throw new E("format");
        return r;
      }),
    getProcessingStages: () =>
      request("getProcessingStages", {}, (v) => {
        const r = object(v, ["stages"], E);
        let total = 0,
          textBytes = 0;
        const text = (value) => {
          const t = snapshotDsiSdkText(value, 1024);
          textBytes += t.bytes?.byteLength ?? 0;
          if (textBytes > 262144) throw new E("capacity");
          return t;
        };
        const stages = list(r.stages, 0, 64, E).map((v, i) => {
          const s = object(v, ["stageIndex", "name", "channels"], E);
          if (s.stageIndex !== i) throw new E("format");
          const channels = list(s.channels, 0, 256, E).map((v, i) => {
            const x = object(v, ["channelIndex", "name", "expression"], E);
            if (x.channelIndex !== i) throw new E("format");
            return {
              channelIndex: i,
              name: text(x.name),
              expression: text(x.expression),
            };
          });
          total += channels.length;
          if (total > 256) throw new E("capacity");
          return {
            stageIndex: i,
            name: text(s.name),
            channels,
          };
        });
        return { stages };
      }),
    readMessages: (maxRecords = 128) =>
      request("readMessages", { maxRecords }, logBatch),
    stopImpedance: () =>
      request("stopImpedance", {}, (v) => {
        const r = object(v, ["nativeReturned", "wasOwned"], E);
        bool(r.nativeReturned);
        bool(r.wasOwned);
        return r;
      }),
    close: () =>
      (closing ??= c.close().then((r) => ({
        ...r,
        ...(r.messages ? { messages: logBatch(r.messages) } : {}),
        forced:
          r.forced ||
          r.callbackDetached !== true ||
          r.disconnected !== true ||
          r.handleClosed !== true ||
          r.messageCallbackDetached !== true ||
          r.impedanceStopAcknowledged !== true ||
          r.analogResetReleased !== true,
        standaloneRecordingStopped: false,
      }))),
  };
  for (const name of [
    "startImpedance",
    "queryBattery",
    "forgetMontage",
    "flushBuffers",
    "clearAlarms",
    "startAnalogReset",
    "lockAnalogReset",
    "releaseAnalogReset",
    "shutdown",
  ])
    result[name] = () => write(name, {}, name === "forgetMontage");
  for (const name of [
    "setMontage",
    "addMontageSource",
    "addMontageExpression",
    "setDefaultReference",
    "setTraditionalReference",
    "useNamingScheme",
    "renameSource",
    "addSourceAliases",
    "setChannelName",
    "setSourceName",
  ])
    result[name] = (a) => write(name, a, true);
  for (const name of [
    "setVerbosity",
    "setBufferDurations",
    "configureBatch",
    "configureBufferingController",
    "flushChannelBuffer",
  ])
    result[name] = (a) => write(name, a);
  return Object.freeze(result);
}
