import { unpackNativeRecordings } from "../native-layout.mjs";
import { snapshotTmsiSagaStructure as snapshot } from "health-codec/local/tmsi/saga";
import {
  coordinateNativeRequests,
  nativeObject,
  nativeInteger,
  nativeList,
} from "../native-requests.mjs";
const savedPrototype = Float32Array.prototype;
function sameLayout(a, b) {
  return (
    a &&
    Object.keys(a).length === 5 &&
    ["fileId", "layoutProvenance", "batchSamples", "maxSampleSets"].every(
      (k) => a[k] === b[k],
    ) &&
    Array.isArray(a.channelIndices) &&
    a.channelIndices.length === b.channelIndices.length &&
    a.channelIndices.every((v, i) => v === b.channelIndices[i])
  );
}
/** Internal composition;the existing SAGA client owns paths,identity and lease. */
export function sagaManagement(
  o,
  pipe,
  { Error: E, runtime, descriptor, args },
) {
  const object = (v, keys) => nativeObject(v, keys, E),
    integer = (v, min, max) => nativeInteger(v, min, max, E),
    c = coordinateNativeRequests(pipe, E);
  let info,
    initial,
    layout,
    sequence,
    reading = false;
  const ready = c.initialize("manage", args(o), (v) => {
    const r = object(v, ["runtime", "descriptor"]);
    info = runtime(r.runtime, o, 17);
    initial = descriptor(r.descriptor, o);
    return {
      runtime: structuredClone(info),
      descriptor: structuredClone(initial),
    };
  });
  const receipt = (value, check) => {
    const r = object(value, ["nativeStatus", "requested"]);
    if (r.nativeStatus !== 0) throw new E("format");
    return { nativeStatus: 0, requested: check(r.requested) };
  };
  const configuration = (value) => {
    const r = object(value, ["configuration", "channels"]),
      cfg = snapshot(r.configuration, "TMSiDevSetConfig");
    if (cfg.DRSerialNumber !== o.expectedSerial) throw new E("ownership");
    if (
      !Array.isArray(r.channels) ||
      r.channels.length < 1 ||
      r.channels.length > 256 ||
      cfg.NrOfChannels !== r.channels.length
    )
      throw new E("input");
    const channels = nativeList(r.channels, 1, 256, E).map((v) =>
      snapshot(v, "TMSiDevSetChCfg"),
    );
    if (
      new Set(channels.map((c) => c.ChanNr)).size !== channels.length ||
      channels.some(
        (c) =>
          c.ChanNr >= channels.length ||
          c.ChanDivider < -1 ||
          c.ChanDivider > 31,
      )
    )
      throw new E("input");
    return { configuration: cfg, channels };
  };
  const fileInfo = (v) => {
    const r = object(v, [
      "metadata",
      "impedanceBuffer",
      "impedanceCapacity",
      ...("transferStop" in v ? ["transferStop"] : ["layout"]),
    ]);
    const metadata = snapshot(r.metadata, "TMSiDevRecDetails");
    integer(r.impedanceCapacity, 0, 256);
    if (
      !Array.isArray(r.impedanceBuffer) ||
      r.impedanceBuffer.length !== r.impedanceCapacity
    )
      throw new E("format");
    const impedanceBuffer = r.impedanceBuffer.map((v) =>
      snapshot(v, "TMSiDevImpReport"),
    );
    return { ...r, metadata, impedanceBuffer };
  };
  const stop = (v) => {
    const r = object(v, ["nativeStatus", "transferWasActive"]);
    if (
      typeof r.transferWasActive !== "boolean" ||
      r.nativeStatus !== (r.transferWasActive ? 0 : null)
    )
      throw new E("format");
    layout = undefined;
    sequence = undefined;
    return r;
  };
  const request = (method, check, args) => c.request(method, check, args);
  return Object.freeze({
    ready,
    get closed() {
      return c.closed;
    },
    get lastFailure() {
      return c.lastFailure;
    },
    runtime() {
      if (!info || c.closed) throw new E("closed");
      return structuredClone(info);
    },
    getConfiguration: () =>
      request("getConfiguration", (v) => descriptor(v, o)),
    getStatus: () =>
      request("getStatus", (v) => {
        const r = object(v, [
          "status",
          "receivedTimeNs",
          "nativeReads",
          "deliveredChunks",
          "emptyReads",
          "allocatedValues",
          "hostQueueChunks",
        ]);
        r.status = snapshot(r.status, "TMSiDevStatReport");
        if (
          r.status.DRSerialNr !== o.expectedSerial ||
          r.status.DSSerialNr !== o.expectedDockSerial
        )
          throw new E("ownership");
        if (typeof r.receivedTimeNs !== "bigint" || r.receivedTimeNs < 0n)
          throw new E("format");
        for (const k of [
          "nativeReads",
          "deliveredChunks",
          "emptyReads",
          "allocatedValues",
          "hostQueueChunks",
        ])
          integer(r[k], 0, Number.MAX_SAFE_INTEGER);
        return r;
      }),
    getFullStatus: () =>
      request("getFullStatus", (v) => {
        const r = object(v, [
          "status",
          "batteries",
          "clock",
          "storage",
          "receivedTimeNs",
        ]);
        r.status = snapshot(r.status, "TMSiDevFullStatReport");
        if (
          r.status.DRSerialNr !== o.expectedSerial ||
          r.status.DSSerialNr !== o.expectedDockSerial
        )
          throw new E("ownership");
        if (
          !Array.isArray(r.batteries) ||
          r.batteries.length > 16 ||
          typeof r.receivedTimeNs !== "bigint"
        )
          throw new E("format");
        r.batteries = r.batteries.map((v) => snapshot(v, "TMSiDevBatReport"));
        r.clock = snapshot(r.clock, "TMSiTime");
        r.storage = snapshot(r.storage, "TMSiDevStorageReport");
        return r;
      }),
    getSensors: () =>
      request("getSensors", (v) => {
        if (!Array.isArray(v) || v.length > 256) throw new E("format");
        return v.map((r) => snapshot(r, "TMSiDevGetSens"));
      }),
    setConfiguration(input) {
      const value = configuration(input);
      return request(
        "setConfiguration",
        (v) => receipt(v, configuration),
        value,
      );
    },
    setClock(input) {
      const clock = snapshot(input, "TMSiTime");
      return request(
        "setClock",
        (v) => receipt(v, (r) => snapshot(r, "TMSiTime")),
        { clock },
      );
    },
    getRecordingConfiguration: () =>
      request("getRecordingConfiguration", (v) => snapshot(v, "TMSiDevRecCfg")),
    setRecordingConfiguration(input) {
      const configuration = snapshot(input, "TMSiDevRecCfg");
      return request(
        "setRecordingConfiguration",
        (v) => receipt(v, (r) => snapshot(r, "TMSiDevRecCfg")),
        { configuration },
      );
    },
    getRecordings(capacity = 128) {
      integer(capacity, 1, 2000);
      return request(
        "getRecordings",
        (v) =>
          unpackNativeRecordings(
            v,
            new URL("./abi.json", import.meta.url),
            "TMSiDevRecList",
            capacity,
            E,
          ),
        { capacity },
      );
    },
    inspectRecording(fileId) {
      integer(fileId, 0, 65535);
      return request(
        "inspectRecording",
        (v) => {
          const r = fileInfo(v);
          if (
            r.metadata.RecFileID !== (fileId > 32767 ? fileId - 65536 : fileId)
          )
            throw new E("ownership");
          r.transferStop = stop(r.transferStop);
          return r;
        },
        { fileId },
      );
    },
    startRecordingDownload(input) {
      const v = object(input, [
        "fileId",
        "channelIndices",
        "layoutProvenance",
        "batchSamples",
        "maxSampleSets",
      ]);
      integer(v.fileId, 0, 65535);
      if (
        !Array.isArray(v.channelIndices) ||
        !v.channelIndices.length ||
        v.channelIndices.length > 256 ||
        v.layoutProvenance !== "host-declared-recording-layout"
      )
        throw new E("input");
      const ids = nativeList(v.channelIndices, 1, 256, E).map((n) =>
          integer(n, 0, 65535),
        ),
        batch = integer(v.batchSamples ?? 128, 1, 4096),
        maximum = integer(v.maxSampleSets, 1, 2147483647),
        data = {
          fileId: v.fileId,
          channelIndices: ids,
          layoutProvenance: v.layoutProvenance,
          batchSamples: batch,
          maxSampleSets: maximum,
        };
      if (new Set(ids).size !== ids.length) throw new E("input");
      return request(
        "startRecordingDownload",
        (value) => {
          const r = fileInfo(value);
          if (
            r.metadata.RecFileID !==
              (v.fileId > 32767 ? v.fileId - 65536 : v.fileId) ||
            !sameLayout(r.layout, data)
          )
            throw new E("format");
          layout = structuredClone(data);
          sequence = undefined;
          return r;
        },
        data,
      );
    },
    async readRecording() {
      if (reading) throw new E("busy");
      reading = true;
      try {
        return await request("readRecording", (value) => {
          if (value === null) return null;
          if (!layout) throw new E("format");
          const r = object(value, [
            "fileId",
            "layoutProvenance",
            "channelIndices",
            "sequence",
            "receivedTimeNs",
            "sampleCount",
            "dataType",
            "samples",
          ]);
          if (
            r.fileId !== layout.fileId ||
            r.layoutProvenance !== layout.layoutProvenance ||
            !Array.isArray(r.channelIndices) ||
            r.channelIndices.length !== layout.channelIndices.length ||
            r.channelIndices.some((v, i) => v !== layout.channelIndices[i]) ||
            r.dataType !== 3 ||
            typeof r.receivedTimeNs !== "bigint" ||
            r.receivedTimeNs < 0n
          )
            throw new E("format");
          integer(r.sequence, 0, Number.MAX_SAFE_INTEGER);
          if (sequence !== undefined && r.sequence <= sequence)
            throw new E("sequence");
          integer(r.sampleCount, 1, layout.batchSamples);
          if (
            !ArrayBuffer.isView(r.samples) ||
            Object.getPrototypeOf(r.samples) !== savedPrototype ||
            !(r.samples.buffer instanceof ArrayBuffer) ||
            r.samples.length !== layout.channelIndices.length * r.sampleCount ||
            r.samples.buffer.byteLength > 4194304
          )
            throw new E("format");
          const samples = new Float32Array(r.samples.length);
          Float32Array.prototype.set.call(samples, r.samples);
          sequence = r.sequence;
          return { ...r, samples };
        });
      } finally {
        reading = false;
      }
    },
    stopRecordingDownload: () => request("stopRecordingDownload", stop),
    getRecordingTransferStatus: () =>
      request("getRecordingTransferStatus", (v) => {
        if (v === null) return null;
        const r = object(v, [
          "fileId",
          "channelIndices",
          "layoutProvenance",
          "batchSamples",
          "maxSampleSets",
          "deliveredSampleSets",
          "sequence",
        ]);
        if (
          !layout ||
          r.fileId !== layout.fileId ||
          r.maxSampleSets !== layout.maxSampleSets
        )
          throw new E("format");
        integer(r.deliveredSampleSets, 0, layout.maxSampleSets);
        integer(r.sequence, 0, Number.MAX_SAFE_INTEGER);
        return r;
      }),
    stats: () => c.stats(),
    close: () =>
      c.close().then((r) => ({ ...r, standaloneRecordingStopped: false })),
  });
}
