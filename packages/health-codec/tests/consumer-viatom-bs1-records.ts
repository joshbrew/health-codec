import { createHealthApi } from "../dist/api/index.js";
import {
  viatomBs1FileDevice,
  createViatomBs1,
  type ViatomBs1Options,
  type ViatomBs1FileEntry,
  type ViatomBs1FileContent,
} from "../dist/local/viatom/bbsm-bs1.js";
declare const options: ViatomBs1Options;
const native = createViatomBs1(options),
  directory = await native.getFileList(),
  entry: ViatomBs1FileEntry = directory.data.files[0],
  signedCount: number = directory.data.sdkCountSigned,
  sdkName: string = entry.sdkName,
  utf8: string | null = entry.utf8.value;
const file = await native.readFileContent(entry, {
    onChunk: (chunk) => {
      const wire: Uint8Array = chunk.raw.raw,
        offset: number = chunk.offset;
      void [wire, offset];
    },
  }),
  data: ViatomBs1FileContent = file.data,
  bytes: Uint8Array = data.content,
  missingClock: "not-established" = data.clockBasis;
void [signedCount, sdkName, utf8, bytes, missingClock];
await native.close();
const d = createHealthApi({
  stored: viatomBs1FileDevice(
    { events: true, profile: true },
    { native: { ...options, fileName: entry, download: { maxChunks: 64 } } },
  ),
}).device("stored");
await d.start({});
const e = await d.getEvents();
if (e.status === "ok") {
  const original: Uint8Array = e.data.events.raw[0].content,
    clock: "not-established" = e.raw.data.clockBasis;
  void [original, clock];
}
const p = await d.getProfile();
if (p.status === "ok") {
  const id: 185 = p.data.profile.sdkModelId,
    length: number = p.data.profile.byteLength;
  void [id, length];
}
const acquisition = d.api.connection().acquisition;
if (acquisition) {
  const ack: boolean = acquisition.metadata.fileReadClosed === true,
    command: number = acquisition.download.end.command;
  void [ack, command];
}
// @ts-expect-error No invented sensor schema for opaque stored files.
d.getRespiration();
// @ts-expect-error No invented stored sample rate.
data.sampleRateHz;
viatomBs1FileDevice(
  { events: true },
  {
    native: {
      ...options,
      fileName: "A",
      // @ts-expect-error Transfer owns its signal; no ignored nested cancellation option.
      download: { signal: new AbortController().signal },
    },
  },
);
await d.disconnect();
