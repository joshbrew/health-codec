import { fileURLToPath } from "node:url";
import {
  BertecError,
  bertecProfile,
  bertecInteger,
  decodeBertecDeviceInfo,
  decodeBertecFrames,
  validateBertecMetadata,
  bertecSourceDevice,
} from "health-codec/local/bertec";
import { openWireProcess } from "../../transports/process/wire-process.mjs";
import { nativeObject } from "../../transports/process/native-validation.mjs";
import { snapshotBertecOptions } from "./options.mjs";
import {
  trackNativeSession,
  untrackNativeSession,
} from "../../native/lifecycle.mjs";
const leases = new Set();
/** Dedicated stdlib Python/ctypes native host;vendor DLL/USB driver remain explicitly installed by host. Never called during registration. */
export function createBertec(input) {
  const o = snapshotBertecOptions(input);
  if (o.signal?.aborted) throw new BertecError("aborted");
  const keys = o.serialNumbers.map((s) => "bertec:" + s);
  if (keys.some((k) => leases.has(k))) throw new BertecError("ownership");
  keys.forEach((k) => leases.add(k));
  let resolveExit;
  let released = false;
  const exit = new Promise((resolve) => {
    resolveExit = resolve;
  });
  let pipe;
  const tracked = { close };
  try {
    pipe = openWireProcess({
      executable: o.pythonExecutable,
      args: [
        "-u",
        "-B",
        o.bridgePath ?? fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      signal: o.signal,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxBytes: 4194304,
      Error: BertecError,
      registerCleanup: false,
      onExit: () => {
        if (released) return;
        released = true;
        keys.forEach((k) => leases.delete(k));
        untrackNativeSession(tracked);
        resolveExit();
      },
    });
  } catch {
    keys.forEach((k) => leases.delete(k));
    throw new BertecError("backend-missing");
  }
  trackNativeSession(tracked);
  async function close() {
    const result = await pipe.close();
    // Server cleanup and explicit disconnect share this actual-exit owner.
    await exit;
    return {
      forced: result.forced,
      processExited: true,
      streamStopped: result.streamStopped === true,
      acquisitionStopped: result.acquisitionStopped === true,
      handleClosed: result.handleClosed === true,
      ...(Number.isInteger(result.nativeStatus)
        ? { nativeStatus: result.nativeStatus }
        : {}),
    };
  }
  let metadata,
    sequence = 0;
  const ready = pipe
    .request("init", {
      libraryPath: o.libraryPath,
      serialNumbers: o.serialNumbers,
      batchFrames: o.batchFrames,
      capacityFrames: o.capacityFrames,
      discoveryTimeoutMs: o.discoveryTimeoutMs,
      leaseMs: o.leaseMs,
      autoZero: o.autoZero,
      streamControl: o.streamControl,
      ...(o.averaging === undefined ? {} : { averaging: o.averaging }),
      ...(o.lowpassFiltering === undefined
        ? {}
        : { lowpassFiltering: o.lowpassFiltering }),
    })
    .then((value) => {
      if (!value || !Array.isArray(value.rawDeviceInfos))
        throw new BertecError("format");
      metadata = validateBertecMetadata(
        {
          ...value,
          devices: value.rawDeviceInfos.map((raw, index) =>
            decodeBertecDeviceInfo(raw, { profile: bertecProfile, index }),
          ),
        },
        o.serialNumbers,
      );
      delete metadata.rawDeviceInfos;
      if (
        metadata.control.syncPinMode !== o.streamControl.syncPinMode ||
        metadata.control.auxPinMode !== o.streamControl.auxPinMode ||
        ![0, 0xffffffff].includes(metadata.control.deviceFilterBitmask)
      )
        throw new BertecError("format");
      for (const key of ["averaging", "lowpassFiltering"]) {
        if (
          o[key] !== undefined &&
          (o[key] > 1
            ? metadata.settings[key] !== o[key]
            : ![0, 1].includes(metadata.settings[key]))
        )
          throw new BertecError("format");
      }
      return structuredClone(metadata);
    })
    .catch((e) => {
      void pipe.close();
      throw e;
    });
  void ready.catch(() => {});
  const request = async (method, args = {}) => {
    await ready;
    return pipe.request(method, args);
  };
  return {
    source: o.source,
    ready,
    get closed() {
      return pipe.closed;
    },
    metadata() {
      if (!metadata || pipe.closed) throw new BertecError("closed");
      return structuredClone(metadata);
    },
    async read() {
      const result = await request("read");
      if (result === null) return null;
      try {
        if (!result || !(result.bytes instanceof Uint8Array))
          throw new BertecError("format");
        return {
          source: o.source,
          receivedTimeMs: Date.now(),
          sequence: sequence++,
          packet: decodeBertecFrames(result.bytes, metadata),
        };
      } catch (e) {
        void pipe.close();
        throw e;
      }
    },
    async command(method, args) {
      const indexed = [
          "deviceDataRate",
          "syncPulseRate",
          "zeroLevelNoise",
          "frequencyGenerationLimits",
        ].includes(method),
        rate = indexed || method === "effectiveDataRate";
      if (
        ![
          "status",
          "bufferedFrames",
          "lastBufferedFrameCounter",
          "autozeroState",
          "zeroNow",
          "deviceDataRate",
          "syncPulseRate",
          "effectiveDataRate",
          "currentControl",
          "settings",
          "zeroLevelNoise",
          "frequencyGenerationLimits",
        ].includes(method) ||
        !args ||
        typeof args !== "object" ||
        Array.isArray(args) ||
        Object.keys(args).some(
          (k) =>
            !indexed ||
            ![
              "deviceIndex",
              ...(method === "zeroLevelNoise" ? ["channelIndex"] : []),
            ].includes(k),
        )
      )
        throw new BertecError("input");
      const fixed = nativeObject(
        args,
        indexed
          ? [
              "deviceIndex",
              ...(method === "zeroLevelNoise" ? ["channelIndex"] : []),
            ]
          : [],
        BertecError,
      );
      if (indexed)
        bertecInteger(fixed.deviceIndex, 0, o.serialNumbers.length - 1);
      await ready;
      if (method === "zeroLevelNoise")
        bertecInteger(
          fixed.channelIndex,
          0,
          metadata.devices[fixed.deviceIndex].channelCount - 1,
        );
      const value = await request(method, fixed);
      try {
        const uint64 = (v) => {
          if (!(v instanceof BigUint64Array) || v.length !== 1)
            throw new BertecError("format");
          return v[0];
        };
        if (method === "lastBufferedFrameCounter") return uint64(value?.value);
        if (method === "currentControl" || method === "settings") {
          const checked = validateBertecMetadata(
            {
              ...metadata,
              [method === "settings" ? "settings" : "control"]: value,
            },
            o.serialNumbers,
          );
          return method === "settings" ? checked.settings : checked.control;
        }
        if (method === "zeroLevelNoise") {
          if (typeof value !== "number") throw new BertecError("format");
          return value;
        }
        if (method === "frequencyGenerationLimits") {
          if (
            typeof value?.minimumHz !== "number" ||
            typeof value?.maximumHz !== "number"
          )
            throw new BertecError("format");
          return { minimumHz: value.minimumHz, maximumHz: value.maximumHz };
        }
        if (rate) {
          if (typeof value?.hz !== "number") throw new BertecError("format");
          return { hz: value.hz, updatedWhen: uint64(value.updatedWhen) };
        }
        if (method === "zeroNow") {
          if (value?.nativeStatus !== 0) throw new BertecError("format");
          return { nativeStatus: 0 };
        }
        if (!Number.isInteger(value)) throw new BertecError("format");
        return value;
      } catch (e) {
        void pipe.close();
        throw e;
      }
    },
    close,
    stats: pipe.stats,
  };
}
/** Familiar getters over one isolated native process. Client setup cannot replace host-pinned source/serial/config/backend choices. */
export function bertecDevice(mapping, input) {
  const options = snapshotBertecOptions(input);
  return bertecSourceDevice(mapping, {
    source: options.source,
    serialNumbers: options.serialNumbers,
    connect: (signal) => createBertec({ ...options, signal }),
  });
}
