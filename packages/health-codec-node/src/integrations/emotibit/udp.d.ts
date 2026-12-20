import type {
  SelectedUdpOptions,
  SelectedUdpReceiver,
} from "../../transports/network/udp.js";
export interface EmotiBitUdpOptions extends SelectedUdpOptions {}
export interface EmotiBitUdpReceiver extends SelectedUdpReceiver {}
/** Built-in selected UDP;shared bounded transport,source-specific errors. No pairing or implicit backend. */
export function openEmotiBitUdpReceiver(
  options: EmotiBitUdpOptions,
): EmotiBitUdpReceiver;
