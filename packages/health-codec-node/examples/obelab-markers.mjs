import { openTcpPort } from "health-codec-node/ports";
import { encodeNirsitByteMarker } from "health-codec/local/obelab";
/** EYE PC2.6 task-marker receiver configured by a trusted operator in Byte mode.
 * This is a task-event input,not sensor acquisition. Socket write completion is not recording acknowledgment.
 */
export async function sendNirsitMarker(host, value, signal) {
  const bytes = encodeNirsitByteMarker(value);
  const port = openTcpPort({
    host,
    port: 60000,
    signal,
    timeoutMs: 5000,
    maxPacketBytes: 1,
  });
  try {
    await port.ready;
    await port.write(bytes);
    return { transportWriteCompleted: true, nativeRecordingConfirmed: false };
  } finally {
    await port.close();
  }
}
