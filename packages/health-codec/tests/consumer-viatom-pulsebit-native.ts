import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPulsebit,
  viatomPulsebitRecordingDevice,
  type ViatomPulsebitNativeOptions,
  type ViatomPulsebitNativeSource,
} from "../dist/local/viatom/pulsebit.js";
declare const options: ViatomPulsebitNativeOptions<"HHM4">;
const c = createViatomPulsebit(options);
await c.ready;
const model: "HHM4" = c.metadata().model,
  id: 76 = c.metadata().sdkModelId,
  branch: string = (await c.getInfo()).BranchCode;
void [model, id, branch];
const list = await c.listFiles(),
  file = await c.readRecording("20261029123456", {
    recording: { checksum: "preserve", waveform: "sdk-linear-2x" },
  });
const slot: number = list.files[0].userSlot,
  name: string | null = list.files[0].recordingName,
  raw: Uint8Array = file.end.raw,
  id2: 76 = file.metadata.sdkModelId;
void [slot, name, raw, id2];
// @ts-expect-error Native Pulsebit has no invented live poll.
c.read();
// @ts-expect-error This family uses a fixed classic protocol profile.
createViatomPulsebit({ ...options, profile: "oxy2" });
declare const native: ViatomPulsebitNativeSource<"HHM4">;
const d = createHealthApi({
  board: viatomPulsebitRecordingDevice(
    { ecg: true, profile: true },
    {
      profile: "pulsebit-sdk139-ecg44",
      model: "HHM4",
      checksum: "preserve",
      source: options.source,
      native,
    },
  ),
}).device("board");
await d.start({});
const receipt = d.api.connection().acquisition();
if (receipt) {
  const m: "HHM4" = receipt.metadata.model,
    i: 76 = receipt.metadata.sdkModelId,
    branch: string = receipt.metadata.info.BranchCode;
  void [m, i, branch];
}
viatomPulsebitRecordingDevice(
  { ecg: true },
  {
    profile: "pulsebit-sdk139-ecg44",
    model: "Pulsebit",
    checksum: "preserve",
    source: options.source,
    // @ts-expect-error Compact native model must match the outer product selection.
    native,
  },
);
viatomPulsebitRecordingDevice(
  { ecg: true },
  // @ts-expect-error Exactly one byte acquisition source.
  {
    profile: "pulsebit-sdk139-ecg44",
    model: "HHM4",
    checksum: "preserve",
    source: options.source,
    native,
    bytes: new Uint8Array(),
  },
);
