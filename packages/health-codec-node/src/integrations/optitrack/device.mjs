import { natNetDevice, NatNetError } from "health-codec/local/optitrack";
import {
  openSelectedUdpReceiver,
  snapshotSelectedUdpOptions,
} from "../../transports/network/udp.mjs";
/** Explicit passive UDP/multicast NatNet4.2. No SDK,commands,discovery or version negotiation. */
export function natNetUdpDevice(input) {
  const { udp, ...options } = input,
    o = { ...options, source: { ...options.source } },
    selected = snapshotSelectedUdpOptions(udp);
  let receiver;
  const definition = natNetDevice({
    ...o,
    openDatagrams: (signal) => {
      receiver = openSelectedUdpReceiver(
        { readTimeoutMs: null, ...selected, signal },
        NatNetError,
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
        if (!receiver) throw new NatNetError("closed");
        return receiver;
      },
    }),
  });
}
