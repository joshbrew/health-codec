import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import {
  BertecError,
  type BertecConnection,
  type BertecSourceOptions,
  type BertecMapping,
  type BertecReading,
  type BertecBatch,
  type BertecMetadata,
  type BertecSignal,
} from "./types.js";
import { validateBertecMetadata, bertecInteger } from "./codec.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type BertecData<K> = K extends "force" | "torque"
  ? BertecSignal
  : K extends "profile"
    ? BertecMetadata
    : K extends "events"
      ? HealthEventBatch<BertecReading>
      : BertecBatch;
export type BertecRoutes<M extends BertecMapping, C> = {
  readonly [K in Keys<M>]: PullRoute<C, BertecReading> & {
    select(r: BertecReading): BertecData<K> | undefined;
  };
};
/** Generic force/torque require explicit serial/channel/unit bindings;full activity preserves every SDK-defined channel and all clocks. Single common demand cursor. */
export function bertecSourceDevice<
  const M extends BertecMapping,
  C extends BertecConnection,
>(
  mapping: M,
  input: BertecSourceOptions<C>,
): PullDeviceDefinition<
  Record<string, never>,
  C,
  BertecReading,
  BertecRoutes<M, C>
> {
  if (
    !mapping ||
    typeof mapping !== "object" ||
    !Object.keys(mapping).length ||
    typeof input?.connect !== "function" ||
    !Array.isArray(input.serialNumbers) ||
    !input.serialNumbers.length ||
    input.serialNumbers.length > 32 ||
    new Set(input.serialNumbers).size !== input.serialNumbers.length ||
    input.serialNumbers.some(
      (s) =>
        typeof s !== "string" ||
        !s.length ||
        s.length > 31 ||
        /[\x00-\x1f]/.test(s),
    )
  )
    throw new BertecError("input");
  const source = createSource(input.source),
    serialNumbers = [...input.serialNumbers],
    selected = structuredClone(mapping),
    metadata = new WeakMap<C, BertecMetadata>();
  for (const [key, value] of Object.entries(selected)) {
    if (!["force", "torque", "activity", "events", "profile"].includes(key))
      throw new BertecError("input");
    if (key === "force" || key === "torque") {
      if (!Array.isArray(value) || !value.length || value.length > 128)
        throw new BertecError("input");
      const seen = new Set();
      for (const b of value) {
        bertecInteger(b.channel, 0, 31);
        if (
          !serialNumbers.includes(b.serial) ||
          typeof b.unit !== "string" ||
          !b.unit.length ||
          b.unit.length > 64 ||
          (b.axis !== undefined &&
            (typeof b.axis !== "string" || b.axis.length > 64))
        )
          throw new BertecError("input");
        const id = `${b.serial}:${b.channel}`;
        if (seen.has(id)) throw new BertecError("input");
        seen.add(id);
      }
    } else if (value !== true) throw new BertecError("input");
  }
  let seq = 0;
  const routes = Object.fromEntries(
    Object.entries(selected).map(([key, value]) => [
      key,
      {
        read: async (c: C) => {
          if (key === "profile")
            return {
              source,
              receivedTimeMs: Date.now(),
              sequence: seq++,
              packet: {
                kind: "profile",
                metadata: structuredClone(metadata.get(c)!),
              },
            };
          const r = await c.read();
          if (
            r &&
            Object.entries(source).some(
              ([key, value]) => r.source[key as keyof typeof source] !== value,
            )
          )
            throw new BertecError("ownership");
          return r;
        },
        select: (r: BertecReading) => {
          if (key === "profile")
            return r.packet.kind === "profile" ? r.packet.metadata : undefined;
          if (r.packet.kind !== "samples") return;
          const batch = r.packet;
          if (key === "activity") return batch;
          if (key === "events")
            return {
              data: {
                events: batch.devices.flatMap((d) =>
                  Array.from({ length: d.rows }, (_, i) => ({
                    clock: {
                      kind: "device",
                      value: d.timestamps[i],
                      unit: "native-tick",
                      clockId: `${source.connectionId}:${d.info.serial}:${d.info.has64BitTimestamp ? "hardware" : "sdk"}-timestamp`,
                    },
                    code: {
                      system: "bertec/pin-status",
                      value: `${d.auxData[i]}:${d.syncData[i]}`,
                    },
                    channel: d.info.serial,
                  })),
                ),
              },
              raw: [r],
              done: false,
            };
          const bindings = value as NonNullable<M["force"]>;
          return {
            rows: batch.rows,
            channels: bindings.map((b) => {
              const d = batch.devices.find((d) => d.info.serial === b.serial);
              if (!d || !d.channels[b.channel]) throw new BertecError("format");
              const c = d.channels[b.channel];
              return {
                serial: b.serial,
                channel: b.channel,
                nativeName: c.name,
                unit: b.unit,
                axis: b.axis,
                values: c.values,
                finite: c.finite,
                timestamps: d.timestamps,
                frameCounters: d.frameCounters,
                hardwareTimestamp: d.info.has64BitTimestamp,
              };
            }),
          };
        },
      },
    ]),
  ) as unknown as BertecRoutes<M, C>;
  return pullDevice({
    id: "bertec:device257",
    transport: source.transport,
    routes,
    connect: (_input, signal) => input.connect(signal),
    validate: async (c) => {
      const checked = validateBertecMetadata(c.metadata(), serialNumbers);
      metadata.set(c, checked);
      for (const key of ["force", "torque"] as const)
        for (const b of selected[key] ?? []) {
          const device = checked.devices.find((d) => d.serial === b.serial)!;
          if (b.channel >= device.channelCount) throw new BertecError("input");
        }
    },
  });
}
