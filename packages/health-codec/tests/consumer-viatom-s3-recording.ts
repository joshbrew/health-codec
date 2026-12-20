import { createHealthApi } from "../dist/api/index.js";
import {
  openViatomS3Recording,
  viatomS3RecordingDevice,
  createViatomS3File,
  type ViatomS3FileOptions,
} from "../dist/local/viatom/oxy-s3.js";
declare const bytes: Uint8Array;
declare const native: ViatomS3FileOptions;
const policy = {
  profile: "oxy-s3-stored-sdk139",
  layout: "trailer88",
  expectedVersion: 7,
  expectedType: 3,
  expectedDeviceModel: 199,
  expectedChannelType: 5,
  expectedChannelBytes: 4,
  checksum: "preserve",
} as const;
const r = openViatomS3Recording(bytes, policy),
  m = r.metadata(),
  b = r.readBlock();
const model: "BBSM S3" = m.model,
  id: 199 = m.sdkModelId,
  clock: null = m.sampleRateHz,
  motion: Uint8Array = b.data.motionFlagsRaw;
void [model, id, clock, motion];
const d = createHealthApi({
  d: viatomS3RecordingDevice(
    { sleep: true, heartRate: true, profile: true },
    { ...policy, source: native.source, bytes },
  ),
}).device("d");
await d.start({});
const s = await d.getSleep();
if (s.status === "ok") {
  const raw: Uint8Array = s.data.sleep.samples.sleepFlagsRaw,
    time: number = s.data.sleep.summary.startTimestampRaw;
  void [raw, time];
  if (s.raw.kind === "oxy-sleep-data") {
    const original: Uint8Array = s.raw.block.data.raw;
    void original;
  }
}
const c = d.api.connection(),
  receipt = c.acquisition();
if (receipt) {
  const done: true = receipt.download.complete;
  void done;
}
c.readBlock(256);
createHealthApi({
  native: viatomS3RecordingDevice(
    { sleep: true },
    {
      ...policy,
      source: native.source,
      native: { ...native, fileName: "20260102030405" },
    },
  ),
});
const files = createViatomS3File(native);
await files.ready;
await files.listFiles();
await files.getInfo();
// @ts-expect-error The file-only workflow does not expose automatic stream controls.
files.setStreaming({ parameters: true });
// @ts-expect-error Stored S3 points do not contain raw optical waveform samples.
d.getPpg();
// @ts-expect-error Explicit native layout selection is required.
openViatomS3Recording(bytes, {
  profile: "oxy-s3-stored-sdk139",
  expectedVersion: 7,
  expectedType: 3,
});
// @ts-expect-error Trailer checksum verification is not established;preservation must be explicit.
openViatomS3Recording(bytes, { ...policy, checksum: "require" });
// @ts-expect-error Classic header selection cannot silently take trailer-only pins.
openViatomS3Recording(bytes, { ...policy, layout: "header80" });
viatomS3RecordingDevice(
  { sleep: true },
  // @ts-expect-error One authoritative acquisition source only.
  {
    ...policy,
    source: native.source,
    bytes,
    native: { ...native, fileName: "capture" },
  },
);
