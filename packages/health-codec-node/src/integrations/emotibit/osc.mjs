import { emotiBitOscDevice, EmotiBitError } from "health-codec/local/emotibit";
import { openEmotiBitUdpReceiver } from "./udp.mjs";
import { snapshotSelectedUdpOptions } from "../../transports/network/udp.mjs";
/** Selected Oscilloscope relay;no tracker discovery/control or optional backend. */
export function emotiBitOscUdpDevice(metrics, input) {
  const o = {
    ...input,
    source: { ...input.source },
    udp: snapshotSelectedUdpOptions(input.udp),
  };
  let receiver;
  const definition = emotiBitOscDevice(metrics, {
    ...o,
    openDatagrams: (signal) => {
      receiver = openEmotiBitUdpReceiver({
        readTimeoutMs: null,
        ...o.udp,
        signal,
      });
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
        if (!receiver) throw new EmotiBitError("closed");
        return receiver;
      },
    }),
  });
}
