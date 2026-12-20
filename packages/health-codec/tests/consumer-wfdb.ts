import {
  openWfdb,
  wfdbDevice,
  readWfdbAnnotations,
  wfdbPhysical,
  type WfdbChannelBlock,
  type WfdbAnnotation,
} from "../dist/files/wfdb.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  openWfdbAnnotations,
  type WfdbNativeAnnotationRecord,
} from "../dist/files/wfdb.js";
import type {
  HealthEvent,
  HealthEventBatch,
  HealthStandardProjection,
} from "../dist/api/index.js";
import {
  encodeWfdbAnnotations,
  encodeWfdbAhaAnnotations,
  copyWfdbAnnotations,
  type WfdbAnnotationWrite,
  type WfdbAhaAnnotationWrite,
} from "../dist/files/wfdb.js";
const c = await openWfdb({
  header: new Uint8Array(),
  files: { "synthetic.dat": new Uint8Array() },
});
const b = await c.readSignals({ startFrame: 0n, frameCount: 2 });
for (const p of b.parts)
  if (p.kind === "signals") {
    const channel: WfdbChannelBlock = p.channels[0];
    const values: Float64Array = wfdbPhysical(channel).values;
    // @ts-expect-error Native counts are not a resampled float image.
    const image: Float32Array = channel.digital;
    void [values, image];
  }
for await (const a of readWfdbAnnotations(new Uint8Array()))
  if (a.kind === "annotation") {
    const exact: bigint = a.sample;
    const aux: Uint8Array | undefined = a.auxiliary[0]?.bytes;
    void [exact, aux];
  }
const api = createHealthApi({
    file: wfdbDevice({ open: async (_input: { name: string }) => c }),
  }),
  file = await api.start("file", { name: "synthetic" }),
  r = await file.getEvents({ startFrame: 0n, frameCount: 2 });
if (r.status === "ok") {
  const kind: "gap" | "signals" | undefined = r.data.events.parts[0]?.kind;
  void kind;
}
// @ts-expect-error No invented alias.
file.specific;
// @ts-expect-error Signal labels are not an inferred heart-rate API.
file.getHeartRate();

import {
  readWfdbAhaAnnotations,
  type WfdbFlacDecoder,
} from "../dist/files/wfdb.js";
for await (const e of readWfdbAhaAnnotations(new Uint8Array(), {
  format: "aha-distribution",
})) {
  if (e.kind === "aha-annotation") {
    const t: bigint = e.time;
    if (e.format === "aha-distribution") {
      const unit: "milliseconds" = e.timeUnit;
      const reserved: Uint8Array = e.reserved;
      // @ts-expect-error Distribution reserved bytes are not native annotation codes.
      e.nativeWfdbCode;
      void [t, unit, reserved];
    } else {
      const code: number = e.nativeWfdbCode;
      const unit: "sample-intervals" = e.timeUnit;
      void [code, unit];
    }
  }
}
const flac: WfdbFlacDecoder = {
  async open({ source, info, signal, maxReadBytes }) {
    const n: bigint | null = info.samples;
    const maximum: number = maxReadBytes;
    void [source, signal, n, maximum];
    return {
      async close() {},
      async read(start, count, abort) {
        const index: bigint = start;
        void [count, abort, index];
        return new Int32Array();
      },
    };
  },
};
await openWfdb({ header: new Uint8Array(), flac });
for (const p of b.parts)
  if (p.kind === "signals")
    for (const compressed of p.compressed ?? []) {
      const format: 508 | 516 | 524 = compressed.format;
      const clock: bigint = compressed.startSample;
      void [format, clock];
    }
const authored: WfdbAnnotationWrite[] = [
  {
    sample: 0n,
    code: 1,
    channel: 2,
    subtype: -1,
    auxiliary: [{ bytes: Uint8Array.of(255), padding: 7 }],
  },
];
const encoded: AsyncGenerator<Uint8Array> = encodeWfdbAnnotations(authored);
const copied: AsyncGenerator<Uint8Array> = copyWfdbAnnotations(
  new Uint8Array(),
  { format: "wfdb" },
);
const ahaWrite: WfdbAhaAnnotationWrite = {
  format: "aha-wfdb",
  timeUnit: "sample-intervals",
  time: 0n,
  code: 78,
  nativeWfdbCode: 1,
};
const ahaEncoded: AsyncGenerator<Uint8Array> = encodeWfdbAhaAnnotations(
  [ahaWrite],
  { format: "aha-wfdb" },
);
// @ts-expect-error Native annotation clocks must remain bigint.
encodeWfdbAnnotations([{ sample: 1, code: 1 }]);
// @ts-expect-error Distribution records require millisecond time units.
const wrongClock: WfdbAhaAnnotationWrite = {
  format: "aha-distribution",
  timeUnit: "sample-intervals",
  time: 0n,
  code: 78,
};
void [encoded, copied, ahaEncoded, wrongClock];
const annotations = openWfdbAnnotations(new Uint8Array(), {
  format: "wfdb",
  clockId: "selected-source",
});
const canonicalBatch: HealthEventBatch<WfdbNativeAnnotationRecord> =
  await annotations.read();
const canonicalEvents: readonly HealthEvent[] = canonicalBatch.data.events;
const projection: HealthStandardProjection = { events: canonicalEvents };
const exactClock: HealthEvent = {
  clock: { kind: "sample", index: 4294967295n, clockId: "selected-source" },
  code: { system: "wfdb", value: 1 },
};
// @ts-expect-error There is no competing top-level events alias.
canonicalBatch.events;
void [projection, exactClock];
