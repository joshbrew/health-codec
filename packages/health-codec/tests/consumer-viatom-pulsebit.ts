import { createHealthApi } from "../dist/api/index.js";
import {
  openViatomPulsebitRecording,
  openViatomPulsebitIndex,
  viatomPulsebitRecordingDevice,
  type ViatomPulsebitRecordingOptions,
} from "../dist/local/viatom/pulsebit.js";
declare const bytes: Uint8Array;
declare const options: ViatomPulsebitRecordingOptions<"HHM4">;
const r = openViatomPulsebitRecording(bytes, options),
  m = r.metadata();
const model: "HHM4" = m.model,
  id: 76 = m.sdkModelId,
  counts: Int16Array = r.readBlock().data.values,
  hr: Uint16Array = r.readHeartRateBlock().data.values;
void [model, id, counts, hr];
const index = openViatomPulsebitIndex(bytes, {
  profile: "pulsebit-sdk139-index17",
  model: "Pulsebit",
  checksum: "preserve",
});
const slot: number = index.readBlock().records[0].userSlot,
  name: string | null = index.readBlock().records[0].recordingName;
void [slot, name];
const d = createHealthApi({
  board: viatomPulsebitRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      ...options,
      bytes,
      source: {
        transport: "file",
        targetUserId: "owner",
        connectionId: "selected",
        deviceId: "recording",
      },
    },
  ),
}).device("board");
await d.start({});
const p = await d.getProfile();
if (p.status === "ok") {
  const id: 76 = p.data.profile.sdkModelId,
    model: "HHM4" = p.data.profile.model;
  void [id, model];
}
const c = d.api.connection();
c.readHeartRateBlock();
// @ts-expect-error Finite recording reader does not pretend to be a native live client.
c.getInfo();
// @ts-expect-error Only selected metrics are available.
d.getSleep();
// @ts-expect-error One canonical native-tools property.
d.specific;
// @ts-expect-error Must acknowledge unverified integrity.
openViatomPulsebitRecording(bytes, { ...options, checksum: "verify" });
// @ts-expect-error Pulsebit is not an ER model alias.
openViatomPulsebitRecording(bytes, { ...options, model: "ER1" });
// @ts-expect-error No silent waveform upsampling policy.
openViatomPulsebitRecording(bytes, { ...options, waveform: "automatic" });
