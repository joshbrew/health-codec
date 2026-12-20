import { pcPeer } from "./viatom-pc60.mjs";
export const ap20Info = () =>
  Uint8Array.of(0xab, 0xcd, 0xef, 65, 80, 45, 50, 48, 0, 255);
export const ap20Serial = () => Uint8Array.of(65, 80, 50, 48, 0, 255);
export const ap20Parameters = (pulse = 65535, flags = 206, battery = 128) =>
  Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, battery, 165);
/** Independent synthetic plaintext peer,not captured hardware or firmware acceptance. */
export function ap20Peer({ model = "AP-20", respond, ...options } = {}) {
  const p = pcPeer({
    ...options,
    model: "PC-60FW",
    info: options.info ?? ap20Info(),
    serial: options.serial ?? ap20Serial(),
    respond: (q) => {
      const custom = respond?.(q);
      if (custom !== undefined) return custom;
      if (q.type === 240 && q.id === 3) return Uint8Array.of(2);
      if (q.type === 240 && q.id === 4) return Uint8Array.of(5, 165);
      if (q.type === 15 && q.id === 17)
        return Uint8Array.of(q.raw[5], [5, 1, 90, 50, 200][q.raw[5]], 165);
      if (q.type === 45 && (q.id === 3 || q.id === 4)) {
        q.emit(45, q.id === 3 ? 4 : 3, Uint8Array.of(165, 255));
        return { noReply: true };
      }
    },
  });
  return { ...p, options: { ...p.options, profile: "ap20-sdk139", model } };
}
