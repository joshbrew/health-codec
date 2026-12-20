import { reference } from "./fixtures/optitrack-reference.mjs";
export { reference };
export { bind, send, close } from "./udp-source.mjs";
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "worker-natnet",
  deviceId: "selected-motive",
  transport: "udp",
};
export const packet = (name) =>
  new Uint8Array(
    Buffer.from(reference.vectors.find((v) => v.name === name).bytes, "base64"),
  );
export function specialFrame() {
  const b = packet("full-frame"),
    v = new DataView(b.buffer);
  let at = 8;
  for (let i = 0; i < 7; i++) at += 8 + v.getInt32(at + 4, true);
  const samples = at + 8 + 12;
  v.setUint32(samples, 0x7fc01234, true);
  v.setFloat32(samples + 4, -0, true);
  v.setFloat32(samples + 8, Infinity, true);
  return b;
}
