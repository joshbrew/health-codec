import { viconOscDevice, ViconError } from "health-codec/local/vicon";
import {
  openSelectedUdpReceiver,
  snapshotSelectedUdpOptions,
} from "../../transports/network/udp.mjs";
/** Inert registration;explicit setup binds one selected passive OSC socket. No SDK,discovery,control or backend download. */
export function viconOscUdpDevice(input) {
  const { udp, ...options } = input,
    o = { ...options, source: { ...options.source } },
    selected = snapshotSelectedUdpOptions(udp);
  let receiver;
  const definition = viconOscDevice({
    ...o,
    openDatagrams: (signal) => {
      receiver = openSelectedUdpReceiver(
        { readTimeoutMs: null, ...selected, signal },
        ViconError,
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
        if (!receiver) throw new ViconError("closed");
        return receiver;
      },
    }),
  });
}
