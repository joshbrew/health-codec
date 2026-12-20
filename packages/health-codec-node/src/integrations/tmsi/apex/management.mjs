import { unpackNativeRecordings } from "../native-layout.mjs";
import {
  snapshotTmsiApexStructure as snapshot,
  validateTmsiApexRecordingDescriptor,
} from "health-codec/local/tmsi/apex";
import {
  nativeObject,
  nativeInteger,
  nativeList,
} from "../native-requests.mjs";
import { apexDiagnostics } from "./tools.mjs";
/** Internal composition using the same APEX process owner and bounded coordinator. */
export function apexManagement(o, c, { Error: E, runtime, descriptor, args }) {
  const object = (v, keys) => nativeObject(v, keys, E),
    integer = (v, min, max) => nativeInteger(v, min, max, E),
    list = (v, min, max) => nativeList(v, min, max, E);
  let info,
    current,
    transfer,
    sequence,
    delivered = 0,
    reading = false;
  const ready = c.initialize("manage", args(o), (v) => {
    const r = object(v, ["runtime", "descriptor"]);
    info = runtime(r.runtime, o, 38);
    current = descriptor(r.descriptor, o);
    return {
      runtime: structuredClone(info),
      descriptor: structuredClone(current),
    };
  });
  const request = (method, check, args) => c.request(method, check, args);
  const receipt = (v, check) => {
    const r = object(v, ["nativeStatus", "requested"]);
    if (r.nativeStatus !== 0) throw new E("format");
    return { nativeStatus: 0, requested: check(r.requested) };
  };
  const rows = (v, kind) => {
    const values = list(v, 1, 256).map((v) => snapshot(v, kind));
    if (new Set(values.map((v) => v.ChanIdx)).size !== values.length)
      throw new E("input");
    return values;
  };
  const recording = (v, fileId) => {
    const d = validateTmsiApexRecordingDescriptor(v);
    if (d.details.RecFileID !== fileId) throw new E("ownership");
    return d;
  };
  const stop = (v) => {
    const r = object(v, ["nativeStatus", "transferWasActive"]);
    if (
      typeof r.transferWasActive !== "boolean" ||
      r.nativeStatus !== (r.transferWasActive ? 0 : null)
    )
      throw new E("format");
    transfer = undefined;
    sequence = undefined;
    delivered = 0;
    return r;
  };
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
    ...apexDiagnostics(c, o, E, true),
    getConfiguration: () =>
      request("getConfiguration", (v) => {
        const d = descriptor(v, o);
        current = structuredClone(d);
        return d;
      }),
    setConfiguration(input) {
      const configuration = snapshot(input, "TMSiDevSamplingCfg");
      return request(
        "setConfiguration",
        (v) => receipt(v, (r) => snapshot(r, "TMSiDevSamplingCfg")),
        { configuration },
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
      request("getRecordingConfiguration", (v) =>
        snapshot(v, "TMSiDevCardRecCfg"),
      ),
    setRecordingConfiguration(input) {
      const configuration = snapshot(input, "TMSiDevCardRecCfg");
      return request(
        "setRecordingConfiguration",
        (v) => receipt(v, (r) => snapshot(r, "TMSiDevCardRecCfg")),
        { configuration },
      );
    },
    getChannelConfiguration: () =>
      request("getChannelConfiguration", (v) => {
        const r = object(v, ["names", "alternateNames", "returnedCount"]);
        integer(r.returnedCount, 0, 256);
        const names = list(r.names, 0, 256).map((v) =>
            snapshot(v, "TMSiDevChName"),
          ),
          alternateNames = list(r.alternateNames, 0, 256).map((v) =>
            snapshot(v, "TMSiDevAltChName"),
          );
        if (
          names.length !== r.returnedCount ||
          alternateNames.length !== r.returnedCount
        )
          throw new E("format");
        return { names, alternateNames, returnedCount: r.returnedCount };
      }),
    setChannelConfiguration(input) {
      const channels = rows(input, "TMSiDevAltChName");
      return request(
        "setChannelConfiguration",
        (v) => receipt(v, (r) => rows(r, "TMSiDevAltChName")),
        { channels },
      );
    },
    getReferenceConfiguration: () =>
      request("getReferenceConfiguration", (v) =>
        list(v, 0, 256).map((v) => snapshot(v, "TMSiDevChanRef")),
      ),
    setReferenceConfiguration(input) {
      const channels = rows(input, "TMSiDevChanRef");
      if (channels.some((v) => ![-1, 0, 1].includes(v.ChanRefStatus)))
        throw new E("input");
      return request(
        "setReferenceConfiguration",
        (v) => receipt(v, (r) => rows(r, "TMSiDevChanRef")),
        { channels },
      );
    },
    setInterfaceConfiguration(input) {
      const v = object(input, ["interface", "control"]);
      if (![1, 6].includes(v.interface)) throw new E("input");
      integer(v.control, 0, 1);
      return request(
        "setInterfaceConfiguration",
        (v) => receipt(v, (r) => object(r, ["interface", "control"])),
        v,
      );
    },
    resetCard: () =>
      request("resetCard", (v) => receipt(v, (r) => object(r, []))),
    resetToFactoryDefaults: () =>
      request("resetToFactoryDefaults", (v) =>
        receipt(v, (r) => object(r, [])),
      ),
    getRecordings(capacity = 128) {
      integer(capacity, 1, 2000);
      return request(
        "getRecordings",
        (v) =>
          unpackNativeRecordings(
            v,
            new URL("./abi.json", import.meta.url),
            "TMSiDevCardFileInfo",
            capacity,
            E,
          ),
        { capacity },
      );
    },
    inspectRecording(fileId) {
      integer(fileId, 0, 65535);
      return request("inspectRecording", (v) => recording(v, fileId), {
        fileId,
      });
    },
    startRecordingDownload(input) {
      const v = object(input, [
          "fileId",
          "startCounter",
          "numberOfSamples",
          "batchSamples",
        ]),
        options = {
          fileId: integer(v.fileId, 0, 65535),
          startCounter: integer(v.startCounter ?? 0, 0, 4294967295),
          numberOfSamples: integer(v.numberOfSamples, 1, 4294967295),
          batchSamples: integer(v.batchSamples ?? 128, 1, 4096),
        };
      return request(
        "startRecordingDownload",
        (v) => {
          const r = object(v, ["descriptor", "request", "batchSamples"]),
            d = recording(r.descriptor, options.fileId),
            req = snapshot(r.request, "TMSiDevSetCardFileReq");
          if (
            req.StartStop !== 1 ||
            req.RecFileID !== options.fileId ||
            req.StartCounter !== options.startCounter ||
            req.NumberOfSamples !== options.numberOfSamples ||
            r.batchSamples !== options.batchSamples
          )
            throw new E("format");
          transfer = {
            ...options,
            channelIndices: d.channels.map((v) => v.ChanIdx),
            layoutProvenance: "native-file-metadata",
          };
          sequence = undefined;
          delivered = 0;
          return { descriptor: d, request: req, batchSamples: r.batchSamples };
        },
        options,
      );
    },
    async readRecording() {
      if (reading) throw new E("busy");
      reading = true;
      try {
        return await request("readRecording", (value) => {
          if (value === null) return null;
          if (!transfer) throw new E("format");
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
          const ids = list(r.channelIndices, 1, 256);
          if (
            r.fileId !== transfer.fileId ||
            r.layoutProvenance !== "native-file-metadata" ||
            ids.length !== transfer.channelIndices.length ||
            ids.some((v, i) => v !== transfer.channelIndices[i]) ||
            r.dataType !== 3 ||
            typeof r.receivedTimeNs !== "bigint" ||
            r.receivedTimeNs < 0n
          )
            throw new E("format");
          integer(r.sequence, 0, Number.MAX_SAFE_INTEGER);
          integer(
            r.sampleCount,
            1,
            Math.min(
              transfer.batchSamples,
              transfer.numberOfSamples - delivered,
            ),
          );
          if (sequence !== undefined && r.sequence <= sequence)
            throw new E("sequence");
          if (
            !ArrayBuffer.isView(r.samples) ||
            Object.getPrototypeOf(r.samples) !== Float32Array.prototype ||
            !(r.samples.buffer instanceof ArrayBuffer) ||
            r.samples.length !== ids.length * r.sampleCount ||
            r.samples.buffer.byteLength > 4194304
          )
            throw new E("format");
          const samples = new Float32Array(r.samples.length);
          Float32Array.prototype.set.call(samples, r.samples);
          sequence = r.sequence;
          delivered += r.sampleCount;
          return { ...r, channelIndices: ids, samples };
        });
      } finally {
        reading = false;
      }
    },
    getRecordingTransferStatus: () =>
      request("getRecordingTransferStatus", (v) => {
        if (v === null) return null;
        const r = object(v, [
          "fileId",
          "startCounter",
          "numberOfSamples",
          "batchSamples",
          "channelIndices",
          "layoutProvenance",
          "deliveredSampleSets",
          "sequence",
        ]);
        if (
          !transfer ||
          [
            "fileId",
            "startCounter",
            "numberOfSamples",
            "batchSamples",
            "layoutProvenance",
          ].some((k) => r[k] !== transfer[k]) ||
          r.deliveredSampleSets !== delivered ||
          r.sequence !== (sequence === undefined ? 0 : sequence + 1)
        )
          throw new E("format");
        const ids = list(r.channelIndices, 1, 256);
        if (
          ids.length !== transfer.channelIndices.length ||
          ids.some((v, i) => v !== transfer.channelIndices[i])
        )
          throw new E("format");
        return { ...r, channelIndices: ids };
      }),
    stopRecordingDownload: () => request("stopRecordingDownload", stop),
    getEvent: () =>
      request("getEvent", (v) => {
        const r = object(v, ["scope", "nativeStatus", "event"]);
        if (
          r.scope !== "driver-global" ||
          ![0, 0x03001009, 0x03001012].includes(r.nativeStatus) ||
          (r.nativeStatus === 0) === (r.event === null)
        )
          throw new E("format");
        return {
          ...r,
          event: r.event === null ? null : snapshot(r.event, "TMSiEvent"),
        };
      }),
    getEventCount: () =>
      request("getEventCount", (v) => {
        const r = object(v, ["scope", "count"]);
        if (r.scope !== "driver-global") throw new E("format");
        integer(r.count, 0, 65535);
        return r;
      }),
    resetEvents: () =>
      request("resetEvents", (v) => {
        const r = object(v, ["scope", "nativeStatus"]);
        if (r.scope !== "driver-global" || r.nativeStatus !== 0)
          throw new E("format");
        return r;
      }),
    stats: () => c.stats(),
    close: () =>
      c.close().then((r) => ({ ...r, standaloneRecordingStopped: false })),
  });
}
