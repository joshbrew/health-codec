import { decodeOscDatagram, oscFloat32, OscError } from "../../local/osc.js";
import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import {
  EmotiBitError,
  emotiBitSignalTags,
  type EmotiBitSignalTag,
  type EmotiBitSignalMetric,
  type EmotiBitOptions,
  type EmotiBitDatagram,
  type EmotiBitCloseReport,
} from "./types.js";
import { emotiBound } from "./codec.js";
import { connectEmotiBitFeed } from "./datagrams.js";
import {
  decodeEmotiBitInfoJson,
  emotiBitChannelInfo,
  type EmotiBitInfoFile,
  type EmotiBitStreamInfo,
} from "./metadata.js";
import type { SourceIdentity } from "../../core/index.js";

/** Native default oscOutputSettings.xml mapping at the audited Oscilloscope revision. Custom patchboards must be passed explicitly;no address-pattern dispatch. */
export const emotiBitOscDefaultPatch = Object.freeze({
  "/EmotiBit/0/PPG:RED": "PR",
  "/EmotiBit/0/PPG:IR": "PI",
  "/EmotiBit/0/PPG:GRN": "PG",
  "/EmotiBit/0/HR": "HR",
  "/EmotiBit/0/EDA": "EA",
  "/EmotiBit/0/SCR:AMP": "SA",
  "/EmotiBit/0/SCR:RIS": "SR",
  "/EmotiBit/0/SCR:FREQ": "SF",
  "/EmotiBit/0/HUMIDITY": "H0",
  "/EmotiBit/0/ACC:X": "AX",
  "/EmotiBit/0/ACC:Y": "AY",
  "/EmotiBit/0/ACC:Z": "AZ",
  "/EmotiBit/0/GYRO:X": "GX",
  "/EmotiBit/0/GYRO:Y": "GY",
  "/EmotiBit/0/GYRO:Z": "GZ",
  "/EmotiBit/0/MAG:X": "MX",
  "/EmotiBit/0/MAG:Y": "MY",
  "/EmotiBit/0/MAG:Z": "MZ",
  "/EmotiBit/0/THERM": "TH",
  "/EmotiBit/0/TEMP": "T0",
} as const);
export interface EmotiBitOscDecodeOptions {
  /** Maximum received datagram bytes,default65507;32–65507. */ readonly maxDatagramBytes?: number;
  /** Total messages+bundle containers,including root;default256,1–4096. Counts empty containers too. */ readonly maxPacketsPerDatagram?: number;
  /** Default8,1–16 nesting levels. */ readonly maxBundleDepth?: number;
  /** Default4096,1–16384 float arguments per message. */ readonly maxSamplesPerMessage?: number;
}
interface OscMessageBase {
  readonly address: string;
  readonly typeTags: string;
  /** Exact message subrange in an owned datagram snapshot. */ readonly raw: Uint8Array;
  readonly offset: number;
  /** Outer→inner native UInt64 NTP words. 1n means immediate;no sensor clock,era expansion,scheduling or synchronization is inferred. */
  readonly bundleTimeTags: readonly bigint[];
}
export type EmotiBitOscMessage =
  | (OscMessageBase & {
      readonly format: "float32";
      readonly samples: Float32Array;
      readonly finite: Uint8Array;
    })
  | (OscMessageBase & {
      /** Non-float argument payload is opaque,not validated/interpreted. It is retained and never promoted to sensor data. */
      readonly format: "uninterpreted";
      readonly argumentPayload: Uint8Array;
    });
export interface EmotiBitOscDatagram {
  readonly raw: Uint8Array;
  readonly messages: readonly EmotiBitOscMessage[];
}
/** Independent OSC receive codec for the vendor float-array profile,bare messages or bundles. Unknown addresses/type payloads remain raw;no CSV header reconstruction. */
export function decodeEmotiBitOscDatagram(
  input: Uint8Array,
  o: EmotiBitOscDecodeOptions = {},
): EmotiBitOscDatagram {
  emotiBound(o.maxSamplesPerMessage ?? 4096, 1, 16384);
  try {
    const decoded = decodeOscDatagram(input, o);
    return {
      raw: decoded.raw,
      messages: decoded.messages.map((m) => {
        const { argumentPayload, ...base } = m;
        return /^,f*$/.test(m.typeTags)
          ? {
              ...base,
              format: "float32" as const,
              ...oscFloat32(m, o.maxSamplesPerMessage),
            }
          : { ...base, format: "uninterpreted" as const, argumentPayload };
      }),
    };
  } catch (e) {
    if (e instanceof OscError) throw new EmotiBitError(e.code);
    throw e;
  }
}

export interface EmotiBitOscSignal<
  T extends EmotiBitSignalTag = EmotiBitSignalTag,
> {
  readonly tag: T;
  readonly address: string;
  readonly samples: Float32Array;
  readonly finite: Uint8Array;
  readonly unit: "native-unspecified";
  /** Optional explicitly host-bound sidecar declaration. No recalibration or sample timestamp interpolation. */ readonly metadata?: EmotiBitStreamInfo;
  readonly clock: "native-sensor-clock-not-forwarded";
  readonly raw: EmotiBitOscMessage;
}
export interface EmotiBitOscBatch extends EmotiBitOscDatagram {
  readonly source: SourceIdentity;
  readonly receivedTimeMs: number;
  readonly receivedDatagramIndex: number;
  readonly peer?: EmotiBitDatagram["peer"];
  readonly info?: EmotiBitInfoFile;
  readonly clock: "native-sensor-clock-not-forwarded";
}
export interface EmotiBitOscConnection {
  readonly closed: boolean;
  read(): Promise<EmotiBitOscBatch>;
  stats(): { readonly datagrams: number; readonly packets: number };
  close(): Promise<EmotiBitCloseReport>;
}
export interface EmotiBitOscOptions
  extends EmotiBitOptions, EmotiBitOscDecodeOptions {}
/** Passive OSC relay ownership,using the same deadline/lease/cancel/close coordinator as native datagrams. Never pairs with or controls the tracker. */
export async function connectEmotiBitOsc(
  input: EmotiBitOscOptions,
): Promise<EmotiBitOscConnection> {
  const o = { ...input },
    info = o.info ? decodeEmotiBitInfoJson(o.info.raw) : undefined;
  // Validate OSC-specific bounds before opening any transport.
  emotiBound(o.maxBundleDepth ?? 8, 1, 16);
  emotiBound(o.maxSamplesPerMessage ?? 4096, 1, 16384);
  return connectEmotiBitFeed(o, (d, c) => {
    const parsed = decodeEmotiBitOscDatagram(d.bytes, {
      ...o,
      maxDatagramBytes: c.maxDatagramBytes,
      maxPacketsPerDatagram: c.maxPacketsPerDatagram,
    });
    return {
      packetCount: parsed.messages.length,
      batch: {
        ...parsed,
        source: c.source,
        receivedTimeMs: d.receivedTimeMs,
        peer: d.peer ? { ...d.peer } : undefined,
        receivedDatagramIndex: c.index,
        clock: "native-sensor-clock-not-forwarded" as const,
        info,
      },
    };
  });
}
export type EmotiBitOscDataMap = {
  readonly [K in EmotiBitSignalMetric]: readonly EmotiBitOscSignal<
    (typeof emotiBitSignalTags)[K][number]
  >[];
};
type OscRoutes<M extends readonly EmotiBitSignalMetric[]> = {
  readonly [K in M[number]]: {
    read: (c: EmotiBitOscConnection) => Promise<EmotiBitOscBatch>;
    select: (b: EmotiBitOscBatch) => EmotiBitOscDataMap[K] | undefined;
  };
};
/** Common selected signal getters over an explicit Oscilloscope relay. No events/clock/counters absent from OSC are synthesized. .api.connection().read() retains every message. */
export function emotiBitOscDevice<
  const M extends readonly EmotiBitSignalMetric[],
>(
  metrics: M,
  input: Omit<EmotiBitOscOptions, "signal"> & {
    readonly patch?: Readonly<Record<string, EmotiBitSignalTag>>;
  },
): PullDeviceDefinition<
  Record<string, never>,
  EmotiBitOscConnection,
  EmotiBitOscBatch,
  OscRoutes<M>
> {
  if (
    !Array.isArray(metrics) ||
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !Object.hasOwn(emotiBitSignalTags, m))
  )
    throw new EmotiBitError("input");
  const o = { ...input, source: { ...input.source } },
    patch = new Map(Object.entries(input.patch ?? emotiBitOscDefaultPatch)),
    validTags = new Set<string>([
      ...Object.values(emotiBitSignalTags).flat(),
      "BI",
      "H0",
      "BV",
      "B%",
      "SD",
    ]);
  if (
    !patch.size ||
    patch.size > 256 ||
    [...patch].some(
      ([a, t]) =>
        !/^\/[\x21-\x7e]{1,1023}$/.test(a) ||
        /[#*,?\[\]{}]/.test(a) ||
        !validTags.has(t),
    )
  )
    throw new EmotiBitError("input");
  const routes: Record<string, unknown> = {};
  for (const metric of metrics)
    routes[metric] = {
      read: (c: EmotiBitOscConnection) => c.read(),
      select: (b: EmotiBitOscBatch) => {
        const tags = emotiBitSignalTags[
            metric as EmotiBitSignalMetric
          ] as readonly string[],
          signals: EmotiBitOscSignal[] = [];
        for (const message of b.messages) {
          const tag = patch.get(message.address);
          if (
            tag &&
            tags.includes(tag) &&
            message.format === "float32" &&
            message.samples.length
          )
            signals.push({
              tag,
              address: message.address,
              samples: message.samples,
              finite: message.finite,
              unit: "native-unspecified",
              metadata: b.info ? emotiBitChannelInfo(b.info, tag) : undefined,
              clock: "native-sensor-clock-not-forwarded",
              raw: message,
            });
        }
        return signals.length ? signals : undefined;
      },
    };
  return pullDevice({
    id: "emotibit:osc",
    transport: "emotibit-osc",
    routes: routes as OscRoutes<M>,
    connect: (setup: Record<string, never>, signal: AbortSignal) => {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new EmotiBitError("ownership");
      return connectEmotiBitOsc({ ...o, signal });
    },
  });
}
