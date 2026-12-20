import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { createSource, type SourceIdentity } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { createViatomBs1, snapshotBs1 } from "./native.js";
import { isBs1ConnectionKey } from "./access.js";
import { decodeViatomBs1FileContent, snapshotBs1FileName } from "./records.js";
import type { ViatomBs1DeviceOptions, ViatomBs1Metadata } from "./types.js";
import type {
  ViatomBs1FileName,
  ViatomBs1FileOptions,
  ViatomBs1FileContent,
  ViatomBs1FileDownload,
} from "./record-types.js";
export type ViatomBs1FileDeviceOptions = { readonly maxBytes?: number } & (
  | {
      readonly bytes: Uint8Array;
      readonly fileName: string;
      readonly source: SourceIdentity;
      readonly native?: never;
    }
  | {
      readonly bytes?: never;
      readonly fileName?: never;
      readonly source?: never;
      readonly native: ViatomBs1DeviceOptions & {
        readonly fileName: ViatomBs1FileName;
        readonly download?: Omit<ViatomBs1FileOptions, "signal" | "maxBytes">;
      };
    }
);
export interface ViatomBs1FileAcquisition {
  readonly metadata: ViatomBs1Metadata;
  readonly download: ViatomBs1FileDownload;
  readonly close: {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    readonly nativeAcquisitionStopped: false;
  };
}
export interface ViatomBs1FileConnection {
  readonly closed: boolean;
  readonly data: ViatomBs1FileContent;
  readonly acquisition: ViatomBs1FileAcquisition | null;
  close(): Promise<void>;
}
export interface ViatomBs1FileProfile {
  readonly model: "BBSM BS1";
  readonly sdkModelId: 185;
  readonly fileName: string;
  readonly byteLength: number;
  readonly layout: "sdk139-uninterpreted-content";
  readonly clockBasis: "not-established";
  readonly integrity: "not-established";
}
export interface ViatomBs1FileMapping {
  /** Exactly one finite raw-file event; no stored sensor schema or clock is invented. */ readonly events?: true;
  /** Filename/byte count/source layout and explicit clock/integrity limits. */ readonly profile?: true;
}
interface Reading {
  readonly source: SourceIdentity;
  readonly data: ViatomBs1FileContent;
  readonly acquisition: ViatomBs1FileAcquisition | null;
  readonly done: true;
}
type Keys<S> = {
  [K in keyof S]-?: undefined extends S[K] ? never : K;
}[keyof S];
type Routes<S> = {
  readonly [K in Keys<S>]: PullRoute<ViatomBs1FileConnection, Reading> & {
    select(
      r: Reading,
    ): K extends "events"
      ? HealthEventBatch<ViatomBs1FileContent>
      : ViatomBs1FileProfile;
  };
};
/** Saved bytes or one native download. Acknowledged END and clean native close are required before exposure; getters reuse one authoritative file buffer. */
export function viatomBs1FileDevice<const S extends ViatomBs1FileMapping>(
  mapping: S & Record<Exclude<keyof S, keyof ViatomBs1FileMapping>, never>,
  input: ViatomBs1FileDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["events", "profile"].includes(k) || v !== true,
    ) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Reflect.ownKeys(input).some(
      (k) =>
        typeof k !== "string" ||
        !["maxBytes", "bytes", "fileName", "source", "native"].includes(k),
    ) ||
    (input.native !== undefined
      ? !input.native ||
        typeof input.native !== "object" ||
        Array.isArray(input.native) ||
        input.bytes !== undefined ||
        input.source !== undefined ||
        input.fileName !== undefined
      : !(input.bytes instanceof Uint8Array))
  )
    throw new ViatomError("input");
  if (
    input.native &&
    Reflect.ownKeys(input.native).some(
      (k) => k !== "fileName" && k !== "download" && !isBs1ConnectionKey(k),
    )
  )
    throw new ViatomError("input");
  const download = input.native?.download;
  if (
    download !== undefined &&
    (!download ||
      typeof download !== "object" ||
      Array.isArray(download) ||
      Reflect.ownKeys(download).some(
        (k) =>
          typeof k !== "string" ||
          !["maxChunks", "timeoutMs", "onChunk"].includes(k),
      ))
  )
    throw new ViatomError("input");
  const max = viatomBound(input.maxBytes ?? 4194304, 1, 67108864),
    connectionInput = input.native
      ? (({ fileName: _, download: __, ...rest }) => rest)(input.native)
      : null,
    native = connectionInput ? snapshotBs1(connectionInput) : null,
    source = native ? native.source : createSource({ ...input.source! }),
    saved = input.bytes
      ? decodeViatomBs1FileContent(input.fileName!, input.bytes, max)
      : null,
    name = input.native ? snapshotBs1FileName(input.native.fileName) : null,
    policy = download ? { ...download } : undefined;
  if (policy) {
    viatomBound(policy.maxChunks ?? 8192, 1, 65536);
    viatomBound(policy.timeoutMs ?? 120000, 1, 3600000);
    if (policy.onChunk !== undefined && typeof policy.onChunk !== "function")
      throw new ViatomError("input");
  }
  const routes = Object.fromEntries(
    Object.keys(mapping).map((key) => [
      key,
      {
        read: async (c: ViatomBs1FileConnection): Promise<Reading> => ({
          source,
          data: c.data,
          acquisition: c.acquisition,
          done: true,
        }),
        select: (r: Reading): unknown =>
          key === "events"
            ? {
                done: true,
                data: {
                  events: [
                    {
                      code: {
                        system: "viatom/bbsm-bs1",
                        value: "file-content",
                      },
                      channel: "uninterpreted-file",
                    },
                  ],
                },
                raw: [r.data],
              }
            : {
                model: "BBSM BS1",
                sdkModelId: 185,
                fileName: r.data.fileName,
                byteLength: r.data.content.byteLength,
                layout: r.data.layout,
                clockBasis: r.data.clockBasis,
                integrity: r.data.integrity,
              },
      },
    ]),
  ) as Routes<S>;
  return pullDevice<
    Record<string, never>,
    ViatomBs1FileConnection,
    Reading,
    Routes<S>
  >({
    id: "viatom:bbsm-bs1-file",
    transport: native ? source.transport : "file",
    routes,
    isDone: (r) => r.done,
    connect: async (_setup, signal) => {
      let data = saved!,
        acquisition: ViatomBs1FileAcquisition | null = null;
      if (native) {
        const c = createViatomBs1({ ...native, signal });
        try {
          await c.ready;
          const result = await c.readFileContent(name!, {
              ...policy,
              maxBytes: max,
              signal,
            }),
            metadata = c.metadata(),
            close = await c.close();
          if (
            close.forced ||
            !close.linkClosed ||
            metadata.fileReadClosed !== true
          )
            throw new ViatomError("transport");
          data = result.data;
          acquisition = { metadata, download: result.download, close };
        } catch (error) {
          await c.close();
          throw error;
        }
      }
      let closed = false;
      return {
        data,
        acquisition,
        get closed() {
          return closed;
        },
        async close() {
          closed = true;
        },
      };
    },
  });
}
