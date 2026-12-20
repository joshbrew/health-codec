import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { checkmeCalendar } from "../checkme/calendar.js";
import { viatomCivilRecordingName } from "../checkme/recording-name.js";
import { viatomEcgDiagnosisFlags } from "../ecg/diagnosis-flags.js";
import {
  viatomPulsebitModels,
  type ViatomPulsebitModel,
  type ViatomPulsebitFileOptions,
  type ViatomPulsebitIndexOptions,
  type ViatomPulsebitIndexRecord,
  type ViatomPulsebitIndex,
  type ViatomPulsebitRecordingOptions,
  type ViatomPulsebitRecording,
  type ViatomPulsebitRecordingMetadata,
} from "./types.js";
function policy<N extends ViatomPulsebitModel>(
  options: ViatomPulsebitFileOptions<N>,
) {
  if (
    !options ||
    typeof options.model !== "string" ||
    !Object.hasOwn(viatomPulsebitModels, options.model) ||
    options.checksum !== "preserve"
  )
    throw new ViatomError("input");
  return {
    model: options.model,
    sdkModelId: viatomPulsebitModels[options.model].sdkModelId,
  };
}
function size(input: Uint8Array, max: number, min: number) {
  if (
    !(input instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer)
  )
    throw new ViatomError("input");
  if (input.length < min) throw new ViatomError("format");
  if (input.length > max) throw new ViatomError("capacity");
}
function indexRecord(raw: Uint8Array): ViatomPulsebitIndexRecord {
  const calendar = checkmeCalendar(raw),
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  return {
    calendar,
    recordingName: calendar.valid ? viatomCivilRecordingName(calendar) : null,
    heartRate: d.getUint16(7, true),
    userSlot: raw[15],
    userSlotKnown: raw[15] <= 2,
    reserved: Uint8Array.from([...raw.subarray(9, 15), raw[16]]),
    raw,
  };
}
/** Strict17-byte native index records. Raw calendars/slot/reserved fields survive;no date or user-slot filtering. */
export function openViatomPulsebitIndex<const N extends ViatomPulsebitModel>(
  input: Uint8Array,
  options: ViatomPulsebitIndexOptions<N>,
): ViatomPulsebitIndex<N> {
  const p = policy(options);
  if (options.profile !== "pulsebit-sdk139-index17")
    throw new ViatomError("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864),
    limit = viatomBound(options.maxRecords ?? 100000, 0, 1000000);
  size(input, max, 0);
  if (input.length % 17) throw new ViatomError("format");
  const records = input.length / 17;
  if (records > limit) throw new ViatomError("capacity");
  let bytes: Uint8Array | undefined = viatomBytes(input, 0, max),
    cursor = 0;
  const metadata = {
    ...p,
    profile: "pulsebit-sdk139-index17" as const,
    bytes: bytes.length,
    records,
    stride: 17 as const,
    nativeListFile: "1dlc.dat" as const,
    integrity: "unverified" as const,
    clockBasis: "record-index" as const,
  };
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...metadata };
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    readBlock(count = 256) {
      check();
      const start = cursor,
        n = Math.min(viatomBound(count, 1, 4096), records - cursor);
      cursor += n;
      const raw = bytes!.slice(start * 17, cursor * 17);
      return {
        start,
        count: n,
        done: cursor === records,
        records: Array.from({ length: n }, (_, i) =>
          indexRecord(raw.subarray(i * 17, (i + 1) * 17)),
        ),
        raw,
      };
    },
    close() {
      bytes = undefined;
    },
  };
}
/** Shared policy snapshot before any file/provider/native I/O. */
export function snapshotPulsebitRecordingOptions<N extends ViatomPulsebitModel>(
  options: ViatomPulsebitRecordingOptions<N>,
) {
  policy(options);
  if (options.profile !== "pulsebit-sdk139-ecg44")
    throw new ViatomError("input");
  const waveform = options.waveform ?? "source",
    calibration = options.calibration ?? "native-counts";
  if (
    !["source", "sdk-linear-2x"].includes(waveform) ||
    !["native-counts", "sdk-ratio"].includes(calibration)
  )
    throw new ViatomError("input");
  return {
    profile: options.profile,
    model: options.model,
    checksum: options.checksum,
    waveform,
    calibration,
    maxBytes: viatomBound(options.maxBytes ?? 4194304, 44, 67108864),
    maxSamples: viatomBound(options.maxSamples ?? 1000000, 0, 8000000),
    ...(options.indexRow !== undefined
      ? { indexRow: viatomBytes(options.indexRow, 17, 17) }
      : {}),
  };
}
/** Native44-byte header +u16 HR +signed16 ECG words. No SDK partial-body repair/interpolation runs by default;bounded batches preserve original bytes. */
export function openViatomPulsebitRecording<
  const N extends ViatomPulsebitModel,
>(
  input: Uint8Array,
  options: ViatomPulsebitRecordingOptions<N>,
): ViatomPulsebitRecording<N> {
  const captured = snapshotPulsebitRecordingOptions(options),
    p = policy(captured),
    { waveform, calibration } = captured,
    max = captured.maxBytes,
    limit = captured.maxSamples;
  size(input, max, 44);
  const pre = new DataView(input.buffer, input.byteOffset, input.byteLength),
    hrBytes = pre.getUint16(0, true),
    waveBytes = pre.getUint32(2, true);
  if (hrBytes % 2 || waveBytes % 2 || input.length !== 44 + hrBytes + waveBytes)
    throw new ViatomError("format");
  const words = waveBytes / 2,
    hrs = hrBytes / 2,
    samples = words * (waveform === "sdk-linear-2x" ? 2 : 1);
  if (words > limit || hrs > limit) throw new ViatomError("capacity");
  let index: ViatomPulsebitIndexRecord | null = null;
  if (captured.indexRow !== undefined) {
    index = indexRecord(captured.indexRow);
  }
  let bytes: Uint8Array | undefined = viatomBytes(input, 44, max),
    waveCursor = 0,
    hrCursor = 0;
  let d: DataView | undefined = new DataView(bytes.buffer);
  const result = d.getUint32(16, true),
    status =
      result === 0
        ? "regular"
        : result === 0xffffffff
          ? "poor-signal"
          : "flags",
    scale = calibration === "sdk-ratio" ? 4033 / 3145632 : null;
  const header: ViatomPulsebitRecordingMetadata<N> = {
    ...p,
    profile: "pulsebit-sdk139-ecg44",
    bytes: bytes.length,
    header: bytes.slice(0, 44),
    reserved: bytes.slice(24, 44),
    heartRateBytes: hrBytes,
    waveBytes,
    heartRateSamples: hrs,
    sourceWords: words,
    samples,
    sdkRecordingSeconds: hrs,
    waveform,
    calibration,
    scaleMillivoltsPerCount: scale,
    sourceSampleRateHz: null,
    documentedSdkDisplayRateHz: 500,
    integrity: "unverified",
    index,
    indexAssociation: index ? "caller-supplied-unverified" : "absent",
    summary: {
      heartRate: d.getUint16(6, true),
      heartRateInvalid: d.getUint16(6, true) === 0,
      stRaw: d.getInt16(8, true),
      sdkStValue: Math.fround(d.getInt16(8, true) / 100),
      qrsRaw: d.getUint16(10, true),
      pvcsRaw: d.getUint16(12, true),
      qtcRaw: d.getUint16(14, true),
      qtRaw: d.getUint16(22, true),
      measureMode: bytes[20],
      filterMode: bytes[21],
      diagnosis: {
        raw: result,
        status,
        isRegular: status === "regular",
        isPoorSignal: status === "poor-signal",
        ...viatomEcgDiagnosisFlags(result, status === "flags"),
      },
    },
  };
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  const sourceWord = (i: number) => d!.getInt16(44 + hrBytes + i * 2, true);
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return structuredClone(header);
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    close() {
      bytes = undefined;
      d = undefined;
    },
    readBlock(count = 256) {
      check();
      const start = waveCursor,
        n = Math.min(viatomBound(count, 1, 4096), samples - waveCursor),
        values = new Int16Array(n),
        provenance = new Uint8Array(n),
        sourceIndices = new Uint32Array(n),
        millivolts = scale === null ? null : new Float64Array(n);
      let first = words,
        last = -1;
      for (let j = 0; j < n; j++) {
        const i = start + j;
        let source = i;
        if (waveform === "source") values[j] = sourceWord(source);
        else if (i === samples - 1) {
          sourceIndices[j] = 0xffffffff;
          provenance[j] = 2;
          continue;
        } else if (i % 2 === 0) {
          source = i / 2;
          values[j] = sourceWord(source);
        } else {
          source = (i + 1) / 2;
          values[j] = Math.trunc(
            (sourceWord(source - 1) + sourceWord(source)) / 2,
          );
          provenance[j] = 1;
          first = Math.min(first, source - 1);
        }
        sourceIndices[j] = source;
        first = Math.min(first, source);
        last = Math.max(last, source);
        if (millivolts) millivolts[j] = values[j] * scale!;
      }
      waveCursor += n;
      const sourceStartWord = last < 0 ? words : first,
        raw =
          last < 0
            ? new Uint8Array()
            : bytes!.slice(
                44 + hrBytes + first * 2,
                44 + hrBytes + (last + 1) * 2,
              );
      return {
        start,
        count: n,
        done: waveCursor === samples,
        data: {
          values,
          millivolts,
          provenance,
          sourceIndices,
          unit: "native-count",
          validity: "not-specified",
          startIndex: start,
          clockBasis:
            waveform === "source" ? "source-word-index" : "sdk-display-index",
          waveform,
          sourceSampleRateHz: null,
          documentedSdkDisplayRateHz: 500,
          scaleMillivoltsPerCount: scale,
          raw,
          sourceStartWord,
        },
      };
    },
    readHeartRateBlock(count = 256) {
      check();
      const start = hrCursor,
        n = Math.min(viatomBound(count, 1, 4096), hrs - hrCursor),
        raw = bytes!.slice(44 + start * 2, 44 + (start + n) * 2),
        view = new DataView(raw.buffer),
        values = new Uint16Array(n),
        invalid = null;
      for (let i = 0; i < n; i++) {
        values[i] = view.getUint16(i * 2, true);
      }
      hrCursor += n;
      return {
        start,
        count: n,
        done: hrCursor === hrs,
        data: {
          values,
          invalid,
          validity: "not-specified",
          unit: "bpm",
          startIndex: start,
          clockBasis: "heart-rate-record-index",
          sampleRateHz: null,
          raw,
        },
      };
    },
  };
}
