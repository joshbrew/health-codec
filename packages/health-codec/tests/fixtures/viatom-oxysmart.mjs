import { pcPeer } from "./viatom-pc60.mjs";
export const oxySmartInfo = () =>
  Uint8Array.of(
    0x12,
    0xab,
    0xf1,
    ...new TextEncoder().encode("OxySmart"),
    0,
    255,
  );
export const oxySmartSerial = () => Uint8Array.of(79, 83, 78, 0, 255);
/** Independent wire peer mechanics from the classic family;identity bytes are synthetic,not a hardware capture. */
export function oxySmartPeer(options = {}) {
  const p = pcPeer({
    ...options,
    info: options.info ?? oxySmartInfo(),
    serial: options.serial ?? oxySmartSerial(),
  });
  return {
    ...p,
    options: { ...p.options, profile: "oxysmart-sdk139", model: "OxySmart" },
  };
}
