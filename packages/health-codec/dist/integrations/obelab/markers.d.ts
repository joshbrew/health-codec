/** EYE PC2.6 external task-marker Byte mode:one unsigned byte,values1..255.
 * No string encoding/framing,automatic task labels,timestamps or sensor-command mapping is inferred.
 * The caller owns its explicit task-marker TCP/UDP transport;local write completion does not establish vendor receipt/recording.
 */
export declare function encodeNirsitByteMarker(value: number): Uint8Array;
