import {
  decodeMendiMessage,
  mendiProtocol,
  type MendiPacket,
} from "health-codec/local/mendi";
const frame = decodeMendiMessage("frame", new Uint8Array([8, 1]));
const nativeCount: number = frame.value.ir_l;
const present: readonly (keyof typeof frame.value)[] = frame.present;
const diagnostics = decodeMendiMessage("diagnostics", new Uint8Array());
const voltage: number | undefined = diagnostics.value.adc?.voltage;
const bytes: Uint8Array = decodeMendiMessage("imu", new Uint8Array()).value
  .data;
const uuid: string = mendiProtocol.characteristics.frame;
// @ts-expect-error A raw optical frame is not a hemoglobin concentration response.
frame.value.hbo;
// @ts-expect-error Characteristic kinds are explicit and closed.
decodeMendiMessage("ppg", new Uint8Array());
// @ts-expect-error Native values are readonly.
frame.value.ir_l = 1;
function narrow(packet: MendiPacket) {
  if (packet.kind === "adc") {
    const v: number = packet.value.voltage;
    void v;
  }
  if (packet.kind === "imu") {
    const v: Uint8Array = packet.value.data;
    void v;
  }
}
void [nativeCount, present, voltage, bytes, uuid, narrow];
import {
  mendiDevice,
  connectMendi,
  encodeMendiCommand,
  type MendiDeviceOptions,
} from "health-codec/local/mendi";
import { createHealthApi } from "health-codec/api";
declare const options: MendiDeviceOptions;
const board = createHealthApi({
  head: mendiDevice({ ...options, notifications: ["frame", "adc"] as const }),
}).device("head");
await board.start({});
const n = await board.getNirs();
if (n.status === "ok") {
  const count: number = n.data.nirs.channels.left.ir;
  const unit: "native-count" = n.data.nirs.unit;
  void [count, unit];
}
const power = await board.getPower();
if (power.status === "ok") {
  const mv: number = power.data.power.voltageMv;
  void mv;
}
const c = board.api.connection(),
  imu = await c.readMessage("imu");
const nativeBytes: Uint8Array = imu.packet.value.data;
const write = await c.setOpticalEnabled(true);
const notAck: false = write.deviceStateConfirmed;
const bytesOut: Uint8Array = encodeMendiCommand("imu", {
  read: 2,
  address: 1,
  data: new Uint8Array(),
});
const adcOnly = createHealthApi({
  head: mendiDevice({ ...options, notifications: ["adc"] as const }),
}).device("head");
// @ts-expect-error No optical getter is offered for ADC-only notification selection.
adcOnly.getNirs();
// @ts-expect-error Native register byte data is not a scalar.
encodeMendiCommand("imu", { read: 0, address: 1, data: 3 });
void [nativeBytes, notAck, bytesOut, connectMendi];
