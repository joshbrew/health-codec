import { pcPeer } from "./viatom-pc60.mjs";
export const pfPodInfo = () => Uint8Array.of(0x12, 0x34, 0x56, 80, 70, 0, 255);
export const pfPodSerial = () => Uint8Array.of(80, 79, 68, 0, 255);
/** Synthetic shared wire mechanics,not captured firmware or an advertised-name recognizer. */
export function pfPodPeer({ model = "PF-10AW1", ...options } = {}) {
  const p = pcPeer({
    ...options,
    info: options.info ?? pfPodInfo(),
    serial: options.serial ?? pfPodSerial(),
  });
  return { ...p, options: { ...p.options, profile: "pf-pod-sdk139", model } };
}
