import {
  ManusDataError,
  projectManusStruct,
  snapshotManusInput,
} from "./reader.js";
import type { ManusDecodeOptions } from "./reader.js";
import { projectManusHapticsStatus } from "./native-haptics.js";
import type { ManusSdk, ManusStructName } from "./types.js";
import type {
  ManusNativeRecord,
  ManusNativeStream,
  ManusNativeConnectionInfo,
  ManusNativeClose,
} from "./native-types.js";
const fail = (): never => {
  throw new ManusDataError("format");
};
const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v)
    ? (v as Record<string, unknown>)
    : fail();
const integer = (v: unknown, min = 0, max = 4294967295): number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max
    ? v
    : fail();
const list = (v: unknown, count?: number): readonly unknown[] =>
  Array.isArray(v) && (count === undefined || v.length === count) ? v : fail();
const unique = (items: readonly unknown[], key: (v: unknown) => unknown) => {
  const ids = new Set();
  for (const item of items) {
    const id = key(item);
    if (ids.has(id)) fail();
    ids.add(id);
  }
};
const strings = (v: unknown): string =>
  typeof v === "string" && v.length > 0 && v.length <= 256 && !v.includes("\0")
    ? v
    : fail();
const sdk = <K extends ManusStructName>(name: K, v: unknown) =>
  projectManusStruct(name, v);
/** Validate one owned native callback envelope. This is a DTO reader,not a socket/ABI parser.
 * One bounded snapshot covers all chunks/unknown fields;raw retains the complete source DTO.
 * Native clocks,units,float special values,typed bytes and user/glove identity are unchanged.
 */
export function decodeManusNativeRecord(
  input: unknown,
  options: ManusDecodeOptions = {},
) {
  const snapshot = snapshotManusInput(input, options),
    r = object(snapshot.value),
    p = r.payload;
  const sequence = integer(r.sequence, 1, Number.MAX_SAFE_INTEGER);
  if (
    typeof r.receivedMonotonicNs !== "bigint" ||
    r.receivedMonotonicNs < 0n ||
    r.receivedMonotonicNs > 18446744073709551615n
  )
    fail();
  let payload: unknown;
  switch (r.stream) {
    case "connected":
    case "disconnected":
      payload = sdk("ManusHost", p);
      break;
    case "system":
      payload = sdk("SystemMessage", p);
      break;
    case "ergonomics": {
      const v = sdk("ErgonomicsStream", p);
      unique(v.data, (x) => {
        const a = x as ManusSdk.ErgonomicsData;
        return `${a.isUserID}:${a.id}`;
      });
      payload = v;
      break;
    }
    case "log": {
      const v = object(p),
        length = integer(v.length),
        severity = integer(v.severity, -2147483648, 2147483647);
      if (
        !(v.bytes instanceof Uint8Array) ||
        Object.getPrototypeOf(v.bytes) !== Uint8Array.prototype ||
        v.bytes.length !== length
      )
        fail();
      payload = Object.freeze({
        ...v,
        length,
        severity,
        bytes: new Uint8Array(v.bytes as Uint8Array),
      });
      break;
    }
    case "landscape": {
      const v = object(p),
        landscape = sdk("Landscape", v.landscape);
      unique(
        landscape.gloveDevices.gloves,
        (x) => (x as ManusSdk.GloveLandscapeData).id,
      );
      const gestureNames =
        v.gestureNames === undefined
          ? undefined
          : list(v.gestureNames, landscape.gestureCount).map((x) =>
              sdk("GestureLandscapeData", x),
            );
      payload = Object.freeze({
        ...v,
        landscape,
        ...(gestureNames === undefined
          ? {}
          : { gestureNames: Object.freeze(gestureNames) }),
      });
      break;
    }
    case "trackers": {
      const v = object(p),
        info = sdk("TrackerStreamInfo", v.info),
        trackers = list(v.trackers, info.trackerCount).map((x) =>
          sdk("TrackerData", x),
        );
      unique(trackers, (x) => (x as ManusSdk.TrackerData).trackerId.id);
      payload = Object.freeze({
        ...v,
        info,
        trackers: Object.freeze(trackers),
      });
      break;
    }
    case "rawDevices": {
      const v = object(p),
        info = sdk("RawDeviceDataInfo", v.info),
        devices = list(v.devices, info.rawDeviceDataCount).map((x) =>
          sdk("RawDeviceData", x),
        );
      unique(devices, (x) => (x as ManusSdk.RawDeviceData).id);
      payload = Object.freeze({ ...v, info, devices: Object.freeze(devices) });
      break;
    }
    case "skeletons":
    case "rawSkeletons": {
      const v = object(p),
        info = sdk("SkeletonStreamInfo", v.info),
        raw = r.stream === "rawSkeletons";
      const skeletons = list(v.skeletons, info.skeletonsCount).map((x) => {
        const a = object(x),
          rowInfo = raw
            ? sdk("RawSkeletonInfo", a.info)
            : sdk("SkeletonInfo", a.info);
        const nodes = list(a.nodes, rowInfo.nodesCount).map((y) =>
          sdk("SkeletonNode", y),
        );
        unique(nodes, (y) => (y as ManusSdk.SkeletonNode).id);
        const nodeInfo =
          a.nodeInfo === undefined
            ? undefined
            : list(a.nodeInfo).map((y) => sdk("NodeInfo", y));
        if (!raw && nodeInfo !== undefined) fail();
        if (nodeInfo) unique(nodeInfo, (y) => (y as ManusSdk.NodeInfo).nodeId);
        return Object.freeze({
          ...a,
          info: rowInfo,
          nodes: Object.freeze(nodes),
          ...(nodeInfo === undefined
            ? {}
            : { nodeInfo: Object.freeze(nodeInfo) }),
        });
      });
      unique(skeletons, (x) => {
        const a = (x as (typeof skeletons)[number]).info;
        return raw
          ? (a as ManusSdk.RawSkeletonInfo).gloveId
          : (a as ManusSdk.SkeletonInfo).id;
      });
      payload = Object.freeze({
        ...v,
        info,
        skeletons: Object.freeze(skeletons),
      });
      break;
    }
    case "gestures": {
      const v = object(p),
        info = sdk("GestureStreamInfo", v.info);
      const sets = list(v.sets, info.gestureProbabilitiesCount).map((x, i) => {
        const a = object(x);
        if (integer(a.sourceIndex) !== i) fail();
        const chunks = list(a.chunks).map((y) =>
          sdk("GestureProbabilities", y),
        );
        if (!chunks.length) fail();
        const first = chunks[0];
        let count = 0;
        for (const chunk of chunks) {
          if (
            chunk.id !== first.id ||
            chunk.isUserID !== first.isUserID ||
            chunk.totalGestureCount !== first.totalGestureCount ||
            (!chunk.gestureCount && first.totalGestureCount !== 0)
          )
            fail();
          count += chunk.gestureCount;
          if (count > first.totalGestureCount) fail();
        }
        if (
          count !== first.totalGestureCount ||
          (count === 0 && chunks.length !== 1)
        )
          fail();
        return Object.freeze({
          ...a,
          sourceIndex: i,
          chunks: Object.freeze(chunks),
        });
      });
      unique(sets, (x) => {
        const c = (x as (typeof sets)[number]).chunks[0];
        return `${c.isUserID}:${c.id}`;
      });
      payload = Object.freeze({ ...v, info, sets: Object.freeze(sets) });
      break;
    }
    default:
      fail();
  }
  const data = Object.freeze({
    ...r,
    sequence,
    receivedMonotonicNs: r.receivedMonotonicNs,
    stream: r.stream as ManusNativeStream,
    payload,
  }) as ManusNativeRecord;
  return Object.freeze({
    data,
    raw: Object.freeze({
      value: snapshot.value,
      ...(snapshot.text === undefined ? {} : { text: snapshot.text }),
      ...(snapshot.bytes ? { bytes: snapshot.bytes } : {}),
    }),
    logicalBytes: snapshot.logicalBytes,
  });
}
/** Exact SDK-reported version is checked by the selected host workflow,not guessed from a host name. */
export function decodeManusNativeConnection(
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusNativeConnectionInfo {
  const r = object(snapshotManusInput(input, options).value);
  if (r.compatible !== true) fail();
  return Object.freeze({
    ...r,
    sdkVersion: strings(r.sdkVersion),
    coreVersion: strings(r.coreVersion),
    sessionId: integer(r.sessionId, 1),
    compatible: true,
    host: sdk("ManusHost", r.host),
  });
}
/** Local SDK cleanup receipt only. A successful source status is not physical confirmation. */
export function decodeManusNativeClose(
  input: unknown,
  options: ManusDecodeOptions = {},
): ManusNativeClose {
  const r = object(snapshotManusInput(input, options).value);
  for (const k of [
    "forced",
    "initialized",
    "callbacksDrained",
    "disconnectAttempted",
    "shutdownAttempted",
  ])
    if (typeof r[k] !== "boolean") fail();
  for (const k of ["initializeCode", "disconnectCode", "shutdownCode"])
    if (r[k] !== undefined) integer(r[k], -2147483648, 2147483647);
  if (r.physicalConfirmation !== "not-reported") fail();
  // Native progress flags must agree with the source receipt. A thrown SDK
  // call may omit its result only when cleanup is explicitly forced.
  if (r.initialized && r.initializeCode !== 0) fail();
  if (!r.initialized && (r.disconnectAttempted || r.shutdownAttempted)) fail();
  if (!r.disconnectAttempted && r.disconnectCode !== undefined) fail();
  if (!r.shutdownAttempted && r.shutdownCode !== undefined) fail();
  if (!r.forced) {
    if (!r.callbacksDrained) fail();
    if (r.initialized && (!r.shutdownAttempted || r.shutdownCode !== 0)) fail();
    if (!r.initialized && r.initializeCode !== undefined) fail();
    if (
      r.disconnectAttempted &&
      r.disconnectCode !== 0 &&
      r.disconnectCode !== 11
    )
      fail();
  }
  const haptics =
    r.haptics === undefined ? undefined : projectManusHapticsStatus(r.haptics);
  if (haptics && !r.forced && (haptics.quarantined || haptics.active.length))
    fail();
  return Object.freeze({
    ...r,
    ...(haptics === undefined ? {} : { haptics }),
    ...(r.lastDisconnect === undefined
      ? {}
      : { lastDisconnect: sdk("ManusHost", r.lastDisconnect) }),
  }) as unknown as ManusNativeClose;
}
