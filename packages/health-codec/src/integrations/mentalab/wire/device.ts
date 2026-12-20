import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import {
  MentalabWireError,
  type MentalabWireSelection,
  type MentalabWireBatch,
  type MentalabWireConnection,
  type MentalabWireOptions,
  type MentalabRecordingOptions,
  type MentalabWireSignal,
  type MentalabWireMotion,
  type MentalabWireEnvironment,
} from "./types.js";
import { mwObject, mwInteger, mentalabExgLayouts } from "./codec.js";
import { connectMentalabWire, mwSource, mwWireConfig } from "./client.js";
import { openMentalabRecording } from "./recording.js";
type Metric<S> =
  | "profile"
  | Extract<keyof S, "eeg" | "emg" | "ecg" | "eog">
  | (S extends { readonly motion: true }
      ? "accelerometer" | "gyroscope" | "magnetometer"
      : never)
  | (S extends { readonly environment: true }
      ? "activity" | "temperature"
      : never)
  | (S extends { readonly events: true } ? "events" : never);
type Reading<C extends MentalabWireConnection> =
  | Awaited<ReturnType<C["read"]>>
  | { readonly profile: ReturnType<C["metadata"]> };
type Data<K, C extends MentalabWireConnection> = K extends "profile"
  ? ReturnType<C["metadata"]>
  : K extends "eeg" | "emg" | "ecg" | "eog"
    ? MentalabWireSignal
    : K extends "accelerometer" | "gyroscope" | "magnetometer"
      ? {
          readonly clock: NonNullable<MentalabWireBatch["packet"]>["clock"];
          readonly motion: MentalabWireMotion;
          readonly axis: K;
        }
      : K extends "events"
        ? HealthEventBatch<NonNullable<MentalabWireBatch["packet"]>>
        : K extends "temperature"
          ? {
              readonly value: number;
              readonly unit: "device-native";
              readonly clock: NonNullable<MentalabWireBatch["packet"]>["clock"];
            }
          : MentalabWireEnvironment;
export type MentalabWireRoutes<
  S,
  C extends MentalabWireConnection = MentalabWireConnection,
> = {
  readonly [K in Metric<S>]: PullRoute<C, Reading<C>> & {
    select(r: Reading<C>): Data<K, C> | undefined;
  };
};
export function validateMentalabWireSelection<S extends MentalabWireSelection>(
  input: S,
): S {
  const s = mwObject(input);
  if (
    Object.keys(s).some(
      (k) =>
        ![
          "exgPacketId",
          "eeg",
          "emg",
          "ecg",
          "eog",
          "motion",
          "environment",
          "events",
        ].includes(k),
    )
  )
    throw new MentalabWireError("input");
  const id = s.exgPacketId;
  if (
    id !== undefined &&
    (typeof id !== "number" ||
      !Number.isSafeInteger(id) ||
      !Object.hasOwn(mentalabExgLayouts, id))
  )
    throw new MentalabWireError("input");
  for (const k of ["motion", "environment", "events"])
    if (s[k] !== undefined && s[k] !== true)
      throw new MentalabWireError("input");
  for (const k of ["eeg", "emg", "ecg", "eog"])
    if (s[k] !== undefined) {
      const list = s[k];
      if (
        id === undefined ||
        !Array.isArray(list) ||
        Object.getPrototypeOf(list) !== Array.prototype ||
        !list.length ||
        list.length > 32 ||
        Reflect.ownKeys(list).length !== list.length + 1
      )
        throw new MentalabWireError("input");
      const max = mentalabExgLayouts[id as keyof typeof mentalabExgLayouts][0],
        seen = new Set<number>();
      for (let i = 0; i < list.length; i++) {
        const d = Object.getOwnPropertyDescriptor(list, String(i));
        if (!d || !("value" in d)) throw new MentalabWireError("input");
        const n = mwInteger(d.value, 0, max - 1);
        if (seen.has(n)) throw new MentalabWireError("input");
        seen.add(n);
      }
      s[k] = list.slice();
    }
  return s as S;
}
export function mentalabPacketDevice<
  const S extends MentalabWireSelection,
  C extends MentalabWireConnection,
>(
  selection: S,
  open: (signal: AbortSignal) => C | Promise<C>,
  id: string,
  transport: string,
) {
  const s = validateMentalabWireSelection(selection);
  // Source callbacks/bytes stay host-only;setup cannot swap a device,clock dialect,owned input or interpretation.
  const routes: Record<string, PullRoute<C, Reading<C>>> = {
      profile: {
        readerKey: "profile",
        read: async (c) => ({
          profile: c.metadata() as ReturnType<C["metadata"]>,
        }),
        select: (r) => ("profile" in r ? r.profile : undefined),
      },
    },
    read = (c: C) => c.read() as Promise<Awaited<ReturnType<C["read"]>>>;
  for (const key of ["eeg", "emg", "ecg", "eog"] as const)
    if (s[key])
      routes[key] = {
        read,
        select: (r) => {
          if (
            "profile" in r ||
            r.packet?.kind !== "exg" ||
            r.packet.id !== s.exgPacketId
          )
            return;
          const p = r.packet;
          return {
            channels: s[key]!.map((i) => p.data.microvolts[i]),
            counts: s[key]!.map((i) => p.data.counts[i]),
            channelIndices: s[key]!,
            unit: "uV",
            clock: p.clock,
            sampleCount: p.data.sampleCount,
            status: p.data.status,
          } satisfies MentalabWireSignal;
        },
      };
  if (s.motion)
    for (const key of ["accelerometer", "gyroscope", "magnetometer"] as const)
      routes[key] = {
        read,
        select: (r) =>
          "profile" in r || r.packet?.kind !== "orientation"
            ? undefined
            : { clock: r.packet.clock, motion: r.packet.data, axis: key },
      };
  if (s.environment) {
    routes.activity = {
      read,
      select: (r) =>
        "profile" in r || r.packet?.kind !== "environment"
          ? undefined
          : r.packet.data,
    };
    routes.temperature = {
      read,
      select: (r) =>
        "profile" in r || r.packet?.kind !== "environment"
          ? undefined
          : {
              value: r.packet.data.temperature,
              unit: "device-native",
              clock: r.packet.clock,
            },
    };
  }
  if (s.events)
    routes.events = {
      read,
      select: (r) => {
        if ("profile" in r) return;
        const p = r.packet;
        if (!p)
          return r.done
            ? { data: { events: [] }, raw: [], done: true }
            : undefined;
        if (p.kind !== "button" && p.kind !== "trigger") return;
        const system =
          p.kind === "button"
            ? "mentalab-wire:button"
            : "mentalab-wire:trigger-" + p.data.direction;
        return {
          data: {
            events: [
              {
                clock: {
                  kind: "device",
                  value: p.clock.ticks,
                  unit: "1/100000s",
                  clockId: p.clock.clockId,
                },
                code: { system, value: p.data.code },
              },
            ],
          },
          raw: [p],
          done: r.done,
        } satisfies HealthEventBatch<typeof p>;
      },
    };
  return pullDevice<
    Record<string, never>,
    C,
    Reading<C>,
    MentalabWireRoutes<S, C>
  >({
    id,
    transport,
    routes: routes as MentalabWireRoutes<S, C>,
    isDone: (r) => ("profile" in r ? false : r.done),
    connect: (setup, signal) => {
      if (setup !== undefined && Reflect.ownKeys(mwObject(setup)).length)
        throw new MentalabWireError("ownership");
      return open(signal);
    },
  });
}
function device<const S extends MentalabWireSelection>(
  selection: S,
  input:
    | Omit<MentalabWireOptions, "signal">
    | Omit<MentalabRecordingOptions, "signal">,
  recording: boolean,
) {
  const options = mwObject(input);
  if ("signal" in options) throw new MentalabWireError("input");
  mwWireConfig(options);
  options.source = mwSource(options.source);
  return mentalabPacketDevice(
    selection,
    (signal) =>
      recording
        ? openMentalabRecording({
            ...options,
            signal,
          } as unknown as MentalabRecordingOptions)
        : connectMentalabWire({
            ...options,
            signal,
          } as unknown as MentalabWireOptions),
    "mentalab:wire:" + (recording ? "recording" : "host-feed"),
    recording ? "file" : "native",
  );
}
/** Familiar selected waveform/motion/environment/event getters from one passive owned host byte cursor. No hidden sensor fusion or native configuration. */
export function mentalabWireDevice<const S extends MentalabWireSelection>(
  selection: S,
  options: Omit<MentalabWireOptions, "signal">,
) {
  return device(selection, options, false);
}
/** Same selected getters/native packet tools over a finite explicitly supplied binary recording. No filesystem/backend install. */
export function mentalabRecordingDevice<const S extends MentalabWireSelection>(
  selection: S,
  options: Omit<MentalabRecordingOptions, "signal">,
) {
  return device(selection, options, true);
}
