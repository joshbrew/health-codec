export { fakeDatagrams } from "./xsens.mjs";
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "vicon-synthetic",
  deviceId: "tracker",
  transport: "udp",
};
export const options = (port, more = {}) => ({
  profile: "tracker-4.3-osc",
  source,
  openDatagrams: () => port,
  timeoutMs: 100,
  closeTimeoutMs: 20,
  ...more,
});
const enc = new TextEncoder();
export function oscString(s) {
  const b = enc.encode(s),
    out = new Uint8Array((b.length + 4) & ~3);
  out.set(b);
  return out;
}
export function join(...arrays) {
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of arrays) {
    out.set(a, at);
    at += a.length;
  }
  return out;
}
export function message(address, tags, values = []) {
  const parts = [oscString(address), oscString("," + tags)];
  for (let i = 0; i < tags.length; i++) {
    const t = tags[i],
      b = new Uint8Array(t === "h" || t === "d" ? 8 : 4),
      v = new DataView(b.buffer);
    if (t === "h") v.setBigInt64(0, BigInt(values[i]));
    else if (t === "i") v.setInt32(0, values[i]);
    else if (t === "d") v.setFloat64(0, values[i]);
    else v.setFloat32(0, values[i]);
    parts.push(b);
  }
  return join(...parts);
}
export function bundle(messages, time = 1n) {
  const b = new Uint8Array(16);
  b.set(oscString("#bundle"));
  new DataView(b.buffer).setBigUint64(8, time);
  return join(
    b,
    ...messages.flatMap((m) => {
      const n = new Uint8Array(4);
      new DataView(n.buffer).setInt32(0, m.length);
      return [n, m];
    }),
  );
}
export const frame = () => message("/vicon/frame", "if", [42, 240]);
