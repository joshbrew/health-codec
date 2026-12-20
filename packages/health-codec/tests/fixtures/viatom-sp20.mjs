import { pcPeer } from "./viatom-pc60.mjs";
export const sp20Info = () =>
  Uint8Array.of(0xab, 0xcd, 0xef, ...new TextEncoder().encode("SP-20"), 0, 255);
export const sp20Serial = () => Uint8Array.of(83, 80, 50, 48, 0, 255);
export function sp20Parameters(pulse = 65535, flags = 0xce, battery = 0x80) {
  return Uint8Array.of(98, pulse & 255, pulse >>> 8, 255, flags, battery, 165);
}
/** Synthetic independent AA55 wire peer;not captured firmware or physical transport acceptance. */
export function sp20Peer({ model = "SP-20", respond, ...options } = {}) {
  const p = pcPeer({
    ...options,
    info: options.info ?? sp20Info(),
    serial: options.serial ?? sp20Serial(),
    respond: (request) => {
      const custom = respond?.(request);
      if (custom !== undefined) return custom;
      if (request.type === 240 && request.id === 3) return Uint8Array.of(2);
      if (request.type === 15 && request.id === 17)
        return Uint8Array.of(
          request.raw[5],
          request.raw[5] === 2 ? 90 : request.raw[5] === 3 ? 50 : 200,
          165,
        );
    },
  });
  return { ...p, options: { ...p.options, profile: "sp20-sdk139", model } };
}
