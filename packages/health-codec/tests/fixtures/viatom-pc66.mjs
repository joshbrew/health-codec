import { pcPeer } from "./viatom-pc60.mjs";
export const pc66Info = () =>
  Uint8Array.of(0x32, 0x15, 0x24, 80, 67, 54, 54, 0, 0xa5);
export const pc66Serial = () => Uint8Array.of(80, 67, 54, 54, 83, 78, 0, 255);
/** Shared synthetic AA55 wire peer;product selection is supplied independently of its request/reply mechanics. */
export function pc66Peer({ model = "PC-66B", ...options } = {}) {
  const p = pcPeer({
    ...options,
    info: options.info ?? pc66Info(),
    serial: options.serial ?? pc66Serial(),
  });
  return { ...p, options: { ...p.options, profile: "pc66-sdk139", model } };
}
