import { ismrmrdDevice } from "health-codec/clinical/ismrmrd";
import { openIsmrmrdFile, connectIsmrmrd } from "./client.mjs";
export function ismrmrdFileDevice() {
  return ismrmrdDevice({
    open: (input, signal) => openIsmrmrdFile({ ...input, signal }),
  });
}
export function ismrmrdTcpDevice() {
  return Object.freeze({
    ...ismrmrdDevice({
      open: (input, signal) => connectIsmrmrd({ ...input, signal }),
    }),
    transport: "tcp",
  });
}
