import { createHealthApi } from "../dist/api/index.js";
import {
  openViatomOxy2PpgRecording,
  viatomOxy2PpgRecordingDevice,
  type ViatomOxy2PpgRecordOptions,
} from "../dist/local/viatom/oxy2-models.js";
declare const bytes: Uint8Array;
const options = {
  profile: "oxy2-sdk139-ppg138",
  expectedVersion: 3,
  expectedType: 7,
} as const satisfies ViatomOxy2PpgRecordOptions;
const reader = openViatomOxy2PpgRecording(bytes, options),
  metadata = reader.metadata(),
  block = reader.readBlock();
const profile: "oxy2-sdk139-ppg138" = metadata.profile,
  rate: null = metadata.sampleRateHz,
  width: 1 | 2 | 3 | 4 = metadata.config.wordBytes,
  words: Uint32Array = block.ppg.values,
  signed: Int32Array | null = block.ppg.sdkSignedValues;
void [profile, rate, width, words, signed];
const ring = createHealthApi({
  ring: viatomOxy2PpgRecordingDevice(
    { ppg: true, profile: true },
    {
      ...options,
      source: { targetUserId: "owner", connectionId: "stored", deviceId: "selected", transport: "file" },
      open: async (signal) => {
        if (signal.aborted) throw Error();
        return bytes;
      },
    },
  ),
}).device("ring");
await ring.start({});
const r = await ring.getPpg();
if (r.status === "ok") {
  const values: Uint32Array = r.data.ppg.values;
  const time: number = r.raw.metadata.timeRawSeconds;
  void [values, time];
  if (r.raw.kind === "ppg-recording") {
    const bytes: Uint8Array = r.raw.block.ppg.raw;
    void bytes;
  }
}
ring.api.connection().readBlock(16);
ring.api.connection().bytes();
// @ts-expect-error No sleep getter is inferred from stored PPG.
ring.getSleep();
// @ts-expect-error Stored PPG has no live IR channel inference.
block.ppg.infrared;
// @ts-expect-error Source profile is mandatory.
openViatomOxy2PpgRecording(bytes, { expectedVersion: 3, expectedType: 7 });
viatomOxy2PpgRecordingDevice(
  // @ts-expect-error No live raw-optical selection on this finite file API.
  { ppg: "raw-optical" },
  {
    ...options,
    source: { targetUserId: "owner", connectionId: "stored", deviceId: "selected", transport: "file" },
    open: () => bytes,
  },
);
