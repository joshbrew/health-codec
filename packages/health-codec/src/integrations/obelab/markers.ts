/** EYE PC2.6 external task-marker Byte mode:one unsigned byte,values1..255.
 * No string encoding/framing,automatic task labels,timestamps or sensor-command mapping is inferred.
 * The caller owns its explicit task-marker TCP/UDP transport;local write completion does not establish vendor receipt/recording.
 */
export function encodeNirsitByteMarker(value: number): Uint8Array {
  if (!Number.isInteger(value) || value < 1 || value > 255)
    throw new RangeError("NIRSIT byte marker must be an integer from 1 to 255");
  return new Uint8Array([value]);
}
