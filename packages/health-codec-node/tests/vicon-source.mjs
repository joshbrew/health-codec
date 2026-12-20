import { reference } from "./fixtures/vicon-reference.mjs";
import { decodeOscDatagram } from "health-codec/local/osc";
export { bind, send, close } from "./udp-source.mjs";
export { reference };
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "worker-vicon",
  deviceId: "selected-tracker",
  transport: "udp",
};
export const packet = () =>
  new Uint8Array(Buffer.from(reference.mixed, "base64"));
export function specialPacket() {
  const d = decodeOscDatagram(packet()),
    m = d.messages.find((x) => x.address === "/vicon/device/EMG/Analog/Ch1"),
    view = new DataView(
      m.argumentPayload.buffer,
      m.argumentPayload.byteOffset,
      m.argumentPayload.byteLength,
    );
  view.setUint32(4, 0x7fc01234);
  view.setFloat32(8, -0);
  view.setFloat32(12, Infinity);
  return d.raw;
}
