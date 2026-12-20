/** Classic command1C:two-byte record count,then count nine-byte IR/red/motion rows.
 * Native optical words are unsigned LE32;SDK Java int views are retained separately.
 * This is not the classic1B display waveform or an automatic S3 stream.
 */
export interface ViatomRawPpgSamples {
    readonly kind: "samples";
    readonly profile: "oxy-raw-ppg-sdk139";
    readonly command: 28;
    readonly count: number;
    readonly infrared: Uint32Array;
    readonly red: Uint32Array;
    /** Zero-copy signed view of infrared.buffer;mutating either view changes both. Native raw bytes remain independent. */
    readonly infraredSdkSigned: Int32Array;
    /** Zero-copy signed view of red.buffer;mutating either view changes both. */
    readonly redSdkSigned: Int32Array;
    /** One original u8 motion value per optical pair,not calibrated XYZ acceleration. */
    readonly motion: Uint8Array;
    readonly unit: "native-count";
    /** Manufacturer's stated nominal rate;not an observed clock or continuity guarantee. */
    readonly nominalSampleRateHz: 150;
    readonly cadenceVerified: false;
    readonly continuity: "not-established";
    /** Complete native payload,including count;no padding,trimming or signal processing. */
    readonly raw: Uint8Array;
}
/** The reviewed dispatcher classifies successful payloads of at most10 bytes as a short response.
 * Its contents are unestablished;this result carries no fabricated zero samples or start/stop claim.
 */
export interface ViatomRawPpgAcknowledgement {
    readonly kind: "acknowledgement";
    readonly profile: "oxy-raw-ppg-sdk139";
    readonly command: 28;
    readonly raw: Uint8Array;
}
export type ViatomRawPpg = ViatomRawPpgSamples | ViatomRawPpgAcknowledgement;
/** Decodes a selected plaintext command1C payload,not a transport frame.
 * Requires exact count/byte agreement before allocating channel arrays;short replies remain opaque.
 */
export declare function decodeViatomRawPpg(input: Uint8Array): ViatomRawPpg;
/** Internal canonical nine-byte optical row parser;S3 zero-row bodies are valid and differ from classic short acknowledgements. */
export declare function readViatomOpticalRows(raw: Uint8Array): {
    count: number;
    infrared: Uint32Array<ArrayBuffer>;
    red: Uint32Array<ArrayBuffer>;
    infraredSdkSigned: Int32Array<ArrayBuffer>;
    redSdkSigned: Int32Array<ArrayBuffer>;
    motion: Uint8Array<ArrayBuffer>;
};
