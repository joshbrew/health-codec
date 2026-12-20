import {
  ViatomError,
  type ViatomOptions,
  type ViatomConnection,
  type ViatomMetadata,
  type ViatomFamily,
  type ViatomClassicIdentity,
} from "./types.js";
import { viatomBound } from "./codec.js";
import { snapshotViatomClassicBinding } from "./classic-binding.js";
import { snapshotViatomA5Binding } from "./a5-binding.js";
import { createViatom } from "./client.js";
type Base<P extends string, N extends string> = Omit<
  ViatomOptions,
  | "source"
  | "signal"
  | "family"
  | "expectedSerial"
  | "expectedInfo"
  | "expectedInfoPayload"
  | "hid"
  | "waveform"
  | "fileAccess"
> & {
  readonly profile: P;
  readonly model: N;
};
export type ViatomOxyFileSetup<
  P extends string,
  N extends string,
  W extends ViatomFamily = ViatomFamily,
> = Base<P, N> &
  Extract<
    | {
        readonly wireFamily: "oxy";
        readonly expectedInfo: ViatomClassicIdentity;
        readonly expectedInfoPayload?: never;
        readonly fileAccess?: never;
      }
    | {
        readonly wireFamily: "oxy2";
        readonly expectedInfo?: never;
        readonly expectedInfoPayload: Uint8Array;
        readonly fileAccess: {
          readonly mode: "host-prepared-plaintext";
          readonly maxChunkBytes: number;
        };
      },
    { readonly wireFamily: W }
  >;
export type ViatomOxyFileOptions<
  P extends string,
  N extends string,
  W extends ViatomFamily = ViatomFamily,
> = ViatomOxyFileSetup<P, N, W> & Pick<ViatomOptions, "source" | "signal">;
export interface ViatomOxyFilePolicy<
  P extends string,
  N extends string,
  I extends number,
  PF extends string,
  R extends string,
> {
  readonly profile: P;
  readonly model: N;
  readonly sdkModelId: I;
  readonly productFamily: PF;
  readonly wires: readonly ViatomFamily[];
  readonly recordingProfile: (wire: ViatomFamily) => R;
}
export interface ViatomOxyFileMetadata<
  P extends string,
  N extends string,
  I extends number,
  PF extends string,
  R extends string,
  W extends ViatomFamily = ViatomFamily,
> extends ViatomMetadata<W> {
  readonly profile: P;
  readonly model: N;
  readonly sdkModelId: I;
  readonly productFamily: PF;
  readonly radio: "classic14839" | "e8fb";
  readonly recordingProfile: R;
}
export interface ViatomOxyFileConnection<
  M extends ViatomMetadata<ViatomFamily>,
  W extends ViatomFamily = ViatomFamily,
> extends Pick<
  ViatomConnection<W>,
  | "ready"
  | "closed"
  | "getInfo"
  | "getBattery"
  | "listFiles"
  | "readFile"
  | "stats"
  | "close"
> {
  metadata(): M;
}
export function snapshotOxyFile<
  P extends string,
  N extends string,
  I extends number,
  PF extends string,
  R extends string,
  W extends ViatomFamily,
>(
  input: ViatomOxyFileOptions<P, N, W>,
  policy: ViatomOxyFilePolicy<P, N, I, PF, R>,
): ViatomOxyFileOptions<P, N, W> {
  if (
    !input ||
    input.profile !== policy.profile ||
    input.model !== policy.model ||
    !policy.wires.includes(input.wireFamily) ||
    ["streams", "responseCounter", "authentication", "waveform"].some((k) =>
      Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  const selected = input as ViatomOxyFileOptions<P, N>;
  if (selected.wireFamily === "oxy")
    return {
      ...input,
      ...snapshotViatomClassicBinding(selected),
    } as ViatomOxyFileOptions<P, N, W>;
  if (
    !input.fileAccess ||
    input.fileAccess.mode !== "host-prepared-plaintext" ||
    Object.hasOwn(input, "expectedInfo")
  )
    throw new ViatomError("input");
  viatomBound(input.fileAccess.maxChunkBytes, 1, 512);
  return {
    ...input,
    ...snapshotViatomA5Binding(input),
  } as ViatomOxyFileOptions<P, N, W>;
}
/** One canonical readonly selected Oxy product file binding;product policies own model,wire and body identity. */
export function createOxyFile<
  P extends string,
  N extends string,
  I extends number,
  PF extends string,
  R extends string,
  W extends ViatomFamily,
>(
  input: ViatomOxyFileOptions<P, N, W>,
  policy: ViatomOxyFilePolicy<P, N, I, PF, R>,
): ViatomOxyFileConnection<ViatomOxyFileMetadata<P, N, I, PF, R, W>, W> {
  const o = snapshotOxyFile(input, policy) as ViatomOxyFileOptions<P, N>,
    c =
      o.wireFamily === "oxy"
        ? createViatom({
            ...o,
            family: "oxy",
            expectedSerial: o.expectedInfo.SN,
          })
        : createViatom({ ...o, family: "oxy2" });
  return Object.freeze({
    ready: c.ready,
    get closed() {
      return c.closed;
    },
    getInfo: c.getInfo,
    getBattery: c.getBattery,
    listFiles: c.listFiles,
    readFile: c.readFile,
    stats: c.stats,
    close: c.close,
    metadata() {
      return {
        ...c.metadata(),
        family: o.wireFamily as W,
        profile: o.profile,
        model: o.model,
        sdkModelId: policy.sdkModelId,
        productFamily: policy.productFamily,
        radio: o.wireFamily === "oxy" ? "classic14839" : "e8fb",
        recordingProfile: policy.recordingProfile(o.wireFamily),
      };
    },
  }) as unknown as ViatomOxyFileConnection<
    ViatomOxyFileMetadata<P, N, I, PF, R, W>,
    W
  >;
}
