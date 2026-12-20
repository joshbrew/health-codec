import { createHealthApi } from "../dist/api/index.js";
import {
  mentalabNativeDevice,
  connectMentalabNative,
  type MentalabNativePort,
  type MentalabCommandReceipt,
  type MentalabNativeBatch,
} from "../dist/local/mentalab-wire.js";
declare const port: MentalabNativePort;
const source = {
  targetUserId: "owner",
  connectionId: "session",
  deviceId: "headset",
  transport: "native",
};
const transport = {
  kind: "host" as const,
  protocol: "ble" as const,
  openPort: () => port,
};
const board = createHealthApi({
  board: mentalabNativeDevice(
    { exgPacketId: 151, eeg: [0], motion: true },
    {
      profile: "explorepy-e0263d7",
      timestampBytes: 8,
      source,
      transport,
      controls: ["samplingRate", "impedance"],
    },
  ),
}).device("board");
await board.start({});
const native = board.api.connection();
const receipt: MentalabCommandReceipt = await native.setSamplingRate(500);
const unknown: "not-established" = receipt.applied;
const status: number = receipt.status.data.status;
void [unknown, status];
await native.setImpedanceMode(true);
const batch: MentalabNativeBatch = await native.read();
const protocol: "ble" | "usb" = batch.native.protocol;
void protocol;
const profile = await board.getProfile();
if (profile.status === "ok") {
  const id: number | null = profile.data.profile.native.observedInfoId;
  void id;
}
// @ts-expect-error No destructive grant.
native.formatMemory();
// @ts-expect-error No test-signal grant.
native.setTestSignal(255);
// @ts-expect-error Unsupported rate.
native.setSamplingRate(123);
// @ts-expect-error Real boolean mode required.
native.setImpedanceMode("on");
// @ts-expect-error No virtual-mask/native alias is invented.
native.setChannelMask(255);
const readonly = await connectMentalabNative({
  profile: "explorepy-e0263d7",
  timestampBytes: 8,
  source,
  transport,
});
// @ts-expect-error Read-only session exposes no ungranted setters.
readonly.setSamplingRate(250);
const memory = await connectMentalabNative({
  profile: "explorepy-e0263d7",
  timestampBytes: 8,
  source,
  transport,
  controls: ["formatMemory", "resetSettings", "testSignal"],
});
await memory.formatMemory();
await memory.resetSettings();
await memory.setTestSignal(0);
// @ts-expect-error No arbitrary opcode dispatcher bypasses grants.
memory.writeCommand(new Uint8Array());
