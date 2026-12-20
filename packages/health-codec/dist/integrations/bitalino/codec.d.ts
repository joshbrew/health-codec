export type BitalinoChannel = 0 | 1 | 2 | 3 | 4 | 5;
export type BitalinoModel = 'bitalino-1' | 'bitalino-2' | 'bitalino-52';
export declare class BitalinoError extends Error {
    readonly code: 'input' | 'crc' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'transport' | 'capacity' | 'unsupported' | 'discontinuity' | 'ownership';
    constructor(code: 'input' | 'crc' | 'closed' | 'busy' | 'aborted' | 'deadline' | 'transport' | 'capacity' | 'unsupported' | 'discontinuity' | 'ownership');
}
/** Hardware mask order, always ascending. Sensor labels/physical units are not inferred from connector IDs. */
export declare function bitalinoChannels(input: readonly BitalinoChannel[]): BitalinoChannel[];
/** BITalino CRC-4 with the final CRC nibble treated as zero. Entire payload is checked, including padding/digital/counter bits. */
export declare function bitalinoCrc(bytes: Uint8Array): number;
export interface BitalinoFrame {
    readonly sequence: number;
    /** Four native digital bits in I/O order; do not infer that all are inputs on every model. */
    readonly digital: readonly [number, number, number, number];
    readonly analog: readonly {
        readonly channel: BitalinoChannel;
        readonly resolutionBits: 10 | 6;
        readonly count: number;
    }[];
    readonly raw: Uint8Array;
}
/** Compile one selected wire layout. First four packed analog values are 10-bit; the fifth/sixth are 6-bit.
 * Sparse masks still follow the firmware's selected-channel order; connector number alone does not determine packed resolution.
 */
export declare function createBitalinoDecoder(input: readonly BitalinoChannel[]): Readonly<{
    channels: readonly BitalinoChannel[];
    resolutionBits: readonly (6 | 10)[];
    frameBytes: number;
    /** Internal/batch fast path: caller supplies correctly sized output arrays; no per-sample array/object allocation. */
    writeFrame: (frame: Uint8Array, analog: readonly Uint16Array[], digital: readonly Uint8Array[], sequences: Uint8Array, index: number) => number;
    decodeFrame(frame: Uint8Array): BitalinoFrame;
}>;
export interface BitalinoState {
    readonly analogChannels: Uint16Array;
    readonly battery: number;
    readonly batteryThreshold: number;
    readonly digitalChannels: readonly [number, number, number, number];
    /** Preserved additional firmware byte on the 5.2 response; no undocumented meaning is invented. */
    readonly extra: Uint8Array;
    readonly raw: Uint8Array;
}
/** Idle state response: six little-endian ADC words, battery word, threshold and digital/CRC byte; 5.2 adds one byte before the final byte. */
export declare function decodeBitalinoState(bytes: Uint8Array, model: Exclude<BitalinoModel, 'bitalino-1'>): BitalinoState;
