import { mrdDevice } from "health-codec/clinical/mrd";
import { openMrdFile, connectMrd } from "./client.mjs";
export function mrdFileDevice() {
  return mrdDevice({
    open: (input, signal) => openMrdFile({ ...input, signal }),
  });
}
export function mrdTcpDevice() {
  return Object.freeze({
    ...mrdDevice({
      open: (input, signal) => connectMrd({ ...input, signal }),
    }),
    transport: "tcp",
  });
}
