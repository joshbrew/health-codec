import { EmotiBitError } from "health-codec/local/emotibit";
import { openSelectedUdpReceiver } from "../../transports/network/udp.mjs";
/** Selected passive UDP;shared bounded transport,source-specific errors. */
export function openEmotiBitUdpReceiver(input) {
  return openSelectedUdpReceiver(input, EmotiBitError);
}
