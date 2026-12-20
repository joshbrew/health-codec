import { mvnDevice, MvnError } from "health-codec/local/xsens";
import {
  openSelectedUdpReceiver,
  snapshotSelectedUdpOptions,
} from "../../transports/network/udp.mjs";
/** Explicit passive MVN UDP source. Registration is inert;setup binds only the chosen local endpoint. No SDK,ROS,discovery or sender controls. */
export function mvnUdpDevice(input) {
  const { udp, ...options } = input,
    o = { ...options, source: { ...options.source } },
    selected = snapshotSelectedUdpOptions(udp);
  let receiver;
  const definition = mvnDevice({
    ...o,
    openDatagrams: (signal) => {
      receiver = openSelectedUdpReceiver(
        { readTimeoutMs: null, ...selected, signal },
        MvnError,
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
        if (!receiver) throw new MvnError("closed");
        return receiver;
      },
    }),
  });
}
