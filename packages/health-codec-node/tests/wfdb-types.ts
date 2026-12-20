import { openWfdbFiles, wfdbDevice } from "health-codec-node/wfdb";
import { createHealthApi } from "health-codec/api";
import type { WfdbBlock, WfdbAnnotation } from "health-codec/files/wfdb";
const c = await openWfdbFiles({
  headerPath: "C:/explicit/record.hea",
  signalFiles: { "record.dat": "C:/explicit/record.dat" },
  annotations: { atr: "C:/explicit/record.atr" },
});
const a = await c.readAnnotations({ annotator: "atr", limit: 10 });
for (const e of a.raw)
  if (e.kind === "annotation") {
    const sample: bigint = e.sample;
    void sample;
  }
const api = createHealthApi({ file: wfdbDevice() }),
  file = await api.start("file", {
    headerPath: "C:/explicit/record.hea",
    signalFiles: { "record.dat": "C:/explicit/record.dat" },
  }),
  r = await file.getEvents({ startFrame: 0n, frameCount: 10 });
if (r.status === "ok") {
  const block: WfdbBlock = r.data.events;
  void block;
}
const native = await file.api
  .connection()
  ?.readAnnotations({ annotator: "atr" });
void native;
// @ts-expect-error No automatic file discovery or path construction.
openWfdbFiles({ recordName: "record" });

const compressed = await openWfdbFiles({
  headerPath: "C:/explicit/record.hea",
  flac: { pythonPath: "C:/explicit/python.exe" },
  annotations: {
    tape: { path: "C:/explicit/notes.aha", format: "aha-distribution" },
    native: { path: "C:/explicit/notes.aha", format: "aha-wfdb" },
  },
});
for (const e of (await compressed.readAnnotations({ annotator: "tape" })).raw)
  if (e.kind === "aha-annotation") {
    const time: bigint = e.time;
    if (e.format === "aha-wfdb") {
      const code: number = e.nativeWfdbCode;
      void code;
    } else {
      const unit: "milliseconds" = e.timeUnit;
      void unit;
    }
    // @ts-expect-error AHA does not store channel indices.
    e.channel;
    void time;
  }
import {
  writeWfdbAnnotationsFile,
  type WfdbAnnotationFileExport,
} from "health-codec-node/wfdb";
import { encodeWfdbAnnotations } from "health-codec/files/wfdb";
const exported: WfdbAnnotationFileExport = await writeWfdbAnnotationsFile({
  path: "C:/explicit/new.atr",
  chunks: encodeWfdbAnnotations([{ sample: 0n, code: 1 }]),
});
const byteCount: bigint = exported.bytesWritten;
const cleanup: "complete" | "temporary-retained" = exported.cleanup;
writeWfdbAnnotationsFile({
  path: "C:/explicit/new.atr",
  // @ts-expect-error File sinks require bytes,not structured annotations.
  chunks: [{ sample: 0n, code: 1 }],
});
void [byteCount, cleanup];

for (const event of a.data.events) {
  const system: string = event.code.system;
  const value: number | string = event.code.value;
  if (event.clock.kind === "sample") {
    const position: number | bigint = event.clock.index;
    void position;
  }
  void [system, value];
}
// @ts-expect-error There is one canonical batch location;no duplicate events alias.
a.events;
