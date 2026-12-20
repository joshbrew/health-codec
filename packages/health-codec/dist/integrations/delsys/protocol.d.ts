/** Delsys MAN-025-3-5: modern and legacy TCP data ports are distinct protocols/layouts. */
export declare const trignoPorts: {
    readonly primary: {
        readonly port: 50043;
        readonly channels: 16;
    };
    readonly aux: {
        readonly port: 50044;
        readonly channels: 144;
    };
    readonly legacyPrimary: {
        readonly port: 50041;
        readonly channels: 16;
    };
    readonly legacyAux: {
        readonly port: 50042;
        readonly channels: 48;
    };
};
export type TrignoPort = keyof typeof trignoPorts;
export declare class TrignoError extends Error {
    readonly code: "input" | "bounds" | "protocol" | "closed" | "busy" | "deadline" | "aborted" | "ownership" | "native-rejected" | "transport" | "stopped";
    /** Original rejected command/body when the native server returned a documented rejection. */
    readonly reply?: {
        readonly command: string;
        readonly text: "INVALID COMMAND" | "CANNOT COMPLETE";
    } | undefined;
    constructor(code: "input" | "bounds" | "protocol" | "closed" | "busy" | "deadline" | "aborted" | "ownership" | "native-rejected" | "transport" | "stopped", 
    /** Original rejected command/body when the native server returned a documented rejection. */
    reply?: {
        readonly command: string;
        readonly text: "INVALID COMMAND" | "CANNOT COMPLETE";
    } | undefined);
}
/** Bounded CRLF/CRLF command-packet framing; TCP receive boundaries are never message boundaries. */
export declare class TrignoReplyDecoder {
    readonly maxBytes: number;
    private bytes;
    private length;
    private text;
    constructor(maxBytes?: number);
    push(input: Uint8Array): readonly string[];
    finish(): void;
}
export interface TrignoSamples {
    readonly port: TrignoPort;
    readonly sequence: number;
    /** Local received-sample counter, not a device timestamp or proof of loss-free acquisition. */
    readonly firstSampleIndex: number;
    readonly sampleRateHz: number;
    readonly samples: {
        readonly values: Float32Array;
        readonly shape: readonly [number, number];
        readonly layout: "row-major";
    };
    /** Exact owned IEEE754 wire bytes, including NaN payloads and inactive channel zeros. */
    readonly raw: Uint8Array;
    readonly nativeLoss: null;
    readonly transportLoss: null;
    readonly acquisitionTimestamps: null;
}
/** Independent float/multiplex decoder. Only a partial row is retained between calls. */
export declare class TrignoDataDecoder {
    readonly port: TrignoPort;
    readonly littleEndian: boolean;
    readonly sampleRateHz: number;
    readonly maxRows: number;
    private tail;
    private sequence;
    private sampleIndex;
    readonly channels: number;
    readonly rowBytes: number;
    constructor(port: TrignoPort, littleEndian: boolean, sampleRateHz: number, maxRows?: number);
    push(input: Uint8Array): readonly TrignoSamples[];
    finish(): void;
    get pendingBytes(): number;
    /** Exact uncompleted row bytes retained for diagnostics,never emitted as samples. */
    get pendingRaw(): Uint8Array<ArrayBuffer>;
}
/** Canonical command names follow Appendix I; RATE? is used rather than prose's inconsistent RATES?. */
export declare const trignoQueries: {
    readonly version: "VERSION?";
    readonly master: "MASTER?";
    readonly slave: "SLAVE?";
    readonly triggers: "TRIGGER?";
    readonly backwardsCompatibility: "BACKWARDS COMPATIBILITY?";
    readonly upsampling: "UPSAMPLING?";
    readonly frameInterval: "FRAME INTERVAL?";
    readonly maxSamplesEmg: "MAX SAMPLES EMG?";
    readonly maxSamplesAux: "MAX SAMPLES AUX?";
    readonly endianness: "ENDIANNESS?";
    readonly baseSerial: "BASE SERIAL?";
    readonly baseFirmware: "BASE FIRMWARE?";
};
export declare const trignoSensorQueries: {
    readonly type: "TYPE?";
    readonly serial: "SERIAL?";
    readonly firmware: "FIRMWARE?";
    readonly paired: "PAIRED?";
    readonly active: "ACTIVE?";
    readonly emgChannelCount: "EMGCHANNELCOUNT?";
    readonly auxChannelCount: "AUXCHANNELCOUNT?";
    readonly startIndex: "STARTINDEX?";
    readonly channelCount: "CHANNELCOUNT?";
    readonly mode: "MODE?";
};
export declare const trignoChannelQueries: {
    readonly gain: "GAIN?";
    readonly samples: "SAMPLES?";
    readonly rate: "RATE?";
    readonly units: "UNITS?";
};
export type TrignoQuery = keyof typeof trignoQueries;
export type TrignoSensorQuery = keyof typeof trignoSensorQueries;
export type TrignoChannelQuery = keyof typeof trignoChannelQueries;
export declare function trignoQueryCommand(query: TrignoQuery): "BACKWARDS COMPATIBILITY?" | "BASE FIRMWARE?" | "BASE SERIAL?" | "ENDIANNESS?" | "FRAME INTERVAL?" | "MASTER?" | "MAX SAMPLES AUX?" | "MAX SAMPLES EMG?" | "SLAVE?" | "TRIGGER?" | "UPSAMPLING?" | "VERSION?";
export declare function trignoSensorCommand(slot: number, query: TrignoSensorQuery): string;
export declare function trignoChannelCommand(slot: number, channel: number, query: TrignoChannelQuery): string;
