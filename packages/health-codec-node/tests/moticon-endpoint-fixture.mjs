import { createConnection } from "node:net";
import { once } from "node:events";
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "moticon-endpoint-test",
  deviceId: "insole",
  transport: "tcp",
};
export const options = {
  profile: "opengo-guide-3.4-u16be",
  source,
  tcp: {
    localAddress: "127.0.0.1",
    localPort: 0,
    remote: { address: "127.0.0.1" },
  },
  timeoutMs: 1000,
};
export function frame(values = []) {
  const bytes = new Uint8Array(values.length + 2);
  new DataView(bytes.buffer).setUint16(0, values.length, false);
  bytes.set(values, 2);
  return bytes;
}
export async function phone(port, extra = {}) {
  const s = createConnection({ host: "127.0.0.1", port, ...extra });
  s.on("error", () => {});
  await once(s, "connect");
  return s;
}
export async function destroy(s) {
  if (!s || s.closed) return;
  const done = once(s, "close").catch(() => {});
  s.destroy();
  await done;
}
export async function until(fn) {
  const end = Date.now() + 1500;
  while (!fn()) {
    if (Date.now() > end) throw new Error("fixture condition deadline");
    await new Promise((r) => setTimeout(r, 2));
  }
}
