import { createHealthApi } from "../dist/api/index.js";
import {
  mentalabRecordingDevice,
  mentalabWireDevice,
  decodeMentalabPacket,
  type MentalabWirePacket,
  type MentalabWireExg,
} from "../dist/local/mentalab-wire.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "owner",
  connectionId: "file",
  deviceId: "headset",
  transport: "file",
};
const options = {
  profile: "explorepy-e0263d7" as const,
  timestampBytes: 8 as const,
  source,
  bytes,
};
const board = createHealthApi({
  board: mentalabRecordingDevice(
    { exgPacketId: 151, eeg: [0, 1], emg: [2], motion: true, events: true },
    options,
  ),
}).device("board");
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const channels: readonly Float64Array[] = eeg.data.eeg.channels;
  const counts: readonly Int32Array[] = eeg.data.eeg.counts;
  const ticks: bigint = eeg.data.eeg.clock.ticks;
  void [channels, counts, ticks];
}
const native = await board.api.connection().read();
if (native.packet?.kind === "exg") {
  const adc: MentalabWireExg = native.packet.data;
  const status: Uint8Array | undefined = adc.status?.ads;
  void status;
}
const events = await board.getEvents();
if (events.status === "ok") {
  const value: string | number | bigint | undefined =
    events.data.events.data.events[0].clock.kind === "device"
      ? events.data.events.data.events[0].clock.value
      : undefined;
  void value;
}
// @ts-expect-error Heart rate is not fabricated from ExG.
board.getHeartRate();
// @ts-expect-error Environment route was not selected.
board.getTemperature();
// @ts-expect-error One canonical native surface.
board.specific;
const p: MentalabWirePacket = decodeMentalabPacket(bytes, {
  profile: "explorepy-e0263d7",
  timestampBytes: 4,
});
if (p.kind === "timestamp") {
  const original: bigint = p.data.hostTimestampWord;
  void original;
}
if (p.kind === "orientation") {
  const quaternion: Float32Array | null = p.data.quaternion;
  void quaternion;
}
// @ts-expect-error Header width must be selected explicitly.
decodeMentalabPacket(bytes, { profile: "explorepy-e0263d7" });
// @ts-expect-error Unknown native waveform family is not silently enabled.
mentalabRecordingDevice({ exgPacketId: 255, eeg: [0] }, options);
mentalabWireDevice(
  { eeg: [0], exgPacketId: 151 },
  // @ts-expect-error Host source identity and owned byte source are required.
  { profile: "explorepy-e0263d7", timestampBytes: 4 },
);
