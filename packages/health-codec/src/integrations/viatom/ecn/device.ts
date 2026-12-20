import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import {
  createViatomEcn,
  createViatomEcnStream,
  snapshotEcnOptions,
} from "./native.js";
import type {
  ViatomEcnOptions,
  ViatomEcnConnection,
  ViatomEcnMetadata,
  ViatomEcnLiveReading,
  ViatomEcnStateReading,
  ViatomEcnDiagnosisReading,
  ViatomEcnWave,
  ViatomEcnState,
  ViatomEcnDiagnosis,
  ViatomEcnStreamOptions,
  ViatomEcnStreamConnection,
  ViatomEcnStreamMetadata,
} from "./types.js";
export interface ViatomEcnMapping {
  readonly ecg?: true;
  readonly activity?: true;
  readonly events?: true;
  readonly profile?: true;
}
type Reading<P> =
  | ViatomEcnLiveReading
  | ViatomEcnStateReading
  | ViatomEcnDiagnosisReading
  | {
      readonly kind: "ecn-profile";
      readonly source: ViatomEcnOptions["source"];
      readonly profile: P;
    };
export type ViatomEcnData<K, P = ViatomEcnMetadata> = K extends "ecg"
  ? ViatomEcnWave
  : K extends "activity"
    ? ViatomEcnState
    : K extends "events"
      ? ViatomEcnDiagnosis
      : P;
export type ViatomEcnRoutes<
  M,
  C = ViatomEcnConnection,
  P = ViatomEcnMetadata,
> = {
  readonly [K in keyof M]: PullRoute<C, Reading<P>> & {
    select(r: Reading<P>): ViatomEcnData<K, P> | undefined;
  };
};
/** One common projection and pull owner; profile chooses demand queries or device-pushed packets. */
function ecnDevice<
  const M extends ViatomEcnMapping,
  C extends (ViatomEcnConnection | ViatomEcnStreamConnection) & {
    metadata(): P;
  },
  P extends ViatomEcnMetadata | ViatomEcnStreamMetadata,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcnMapping>, never>,
  input: ViatomEcnOptions | ViatomEcnStreamOptions,
  connect: (signal: AbortSignal) => C,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["ecg", "activity", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const stream = input.profile === "ecn-sdk139-stream",
    source = input.source;
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c: C): Promise<Reading<P> | null> => {
          if (k === "profile")
            return { kind: "ecn-profile", source, profile: c.metadata() as P };
          if (k === "events") {
            const r = await c.getDiagnosisResult();
            return r.data.entries.length ? r : null;
          }
          if (k === "activity" && !stream) return c.getState();
          const r = await c.read();
          return r && (k === "activity" || r.data.wave.values.length)
            ? r
            : null;
        },
        select: (r: Reading<P>) => {
          if (k === "profile")
            return r.kind === "ecn-profile" ? r.profile : undefined;
          if (k === "events")
            return r.kind === "ecn-diagnosis" ? r.data : undefined;
          if (k === "activity")
            return r.kind === "ecn-state"
              ? r.data
              : r.kind === "ecn-live" || r.kind === "ecn-collect"
                ? r.data.state
                : undefined;
          return r.kind === "ecn-live" || r.kind === "ecn-collect"
            ? r.data.wave
            : undefined;
        },
      },
    ]),
  ) as ViatomEcnRoutes<M, C, P>;
  return pullDevice<
    Record<string, never>,
    C,
    Reading<P>,
    ViatomEcnRoutes<M, C, P>
  >({
    id: "viatom:ecn",
    transport: source.transport,
    routes,
    connect: (_input, signal) => connect(signal),
  });
}
/** Selected readonly common getters and full native .api.connection(); one exclusive demand cursor. */
export function viatomEcnDevice<const M extends ViatomEcnMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcnMapping>, never>,
  input: Omit<ViatomEcnOptions, "signal">,
) {
  if (input?.profile !== "ecn-sdk139-demand") throw new ViatomError("input");
  const o = snapshotEcnOptions(input);
  return ecnDevice<M, ViatomEcnConnection, ViatomEcnMetadata>(
    mapping,
    o,
    (signal) => createViatomEcn({ ...o, signal }),
  );
}
/** Explicit stream profile: common ECG/activity consume the bounded native FIFO; optional startup commands are opt-in. */
export function viatomEcnStreamDevice<const M extends ViatomEcnMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcnMapping>, never>,
  input: Omit<ViatomEcnStreamOptions, "signal">,
) {
  if (input?.profile !== "ecn-sdk139-stream") throw new ViatomError("input");
  const o = snapshotEcnOptions(input);
  return ecnDevice<M, ViatomEcnStreamConnection, ViatomEcnStreamMetadata>(
    mapping,
    o,
    (signal) => createViatomEcnStream({ ...o, signal }),
  );
}
