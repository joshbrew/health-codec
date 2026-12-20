import type { ViatomVentilatorMetadataData } from "./metadata-types.js";
/** Internal canonical read-only metadata dispatch table;query names/code/expected kind are shared by encoder/session. */
export declare const ventilatorQueries: Readonly<{
    readonly "rt-param": Readonly<{
        command: 54;
        kind: "parameters";
    }>;
    readonly "rt-state": Readonly<{
        command: 53;
        kind: "state";
    }>;
    readonly info: Readonly<{
        command: 225;
        kind: "info";
    }>;
    readonly "version-info": Readonly<{
        command: 21;
        kind: "version-info";
    }>;
    readonly "system-setting": Readonly<{
        command: 22;
        kind: "system-setting";
    }>;
    readonly "measure-setting": Readonly<{
        command: 24;
        kind: "measure-setting";
    }>;
    readonly "ventilation-setting": Readonly<{
        command: 32;
        kind: "ventilation-setting";
    }>;
    readonly "warning-setting": Readonly<{
        command: 34;
        kind: "warning-setting";
    }>;
}>;
/** Internal reader of the caller-owned validated body; no extra copies on the waveform path. */
export declare function decodeVentilatorMetadata(command: number, input: Uint8Array): ViatomVentilatorMetadataData | null;
/** Queue accounting for dynamically created source text only;static tags/keys are shared. */
export declare function ventilatorMetadataStringBytes(value: unknown): number;
