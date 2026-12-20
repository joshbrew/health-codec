import { moticonUdpDevice, MoticonError } from "health-codec/local/moticon";
import {
  openSelectedUdpReceiver,
  snapshotSelectedUdpOptions,
} from "../../transports/network/udp.mjs";
/** Inert registration. Only start binds a passive,peer-selected socket; no discovery or sender control. */
export function moticonUdpDeviceNode(mapping, input) {
  const { udp, ...options } = input,
    selected = snapshotSelectedUdpOptions(udp);
  let receiver;
  const definition = moticonUdpDevice(mapping, {
    ...options,
    openDatagrams: (signal) => {
      receiver = openSelectedUdpReceiver(
        { readTimeoutMs: null, ...selected, signal },
        MoticonError,
      );
      return receiver;
    },
  });
  return Object.freeze({
    ...definition,
    api: Object.freeze({
      ...definition.api,
      get lastCloseResult() {
        return definition.api.lastCloseResult;
      },
      udp() {
        if (!receiver) throw new MoticonError("closed");
        return receiver;
      },
    }),
  });
}
