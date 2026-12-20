import { type OpenLifuComponent, type OpenLifuObservation } from "./types.js";
/** Internal own-data configuration snapshot. Accessors and unknown/symbol keys are rejected before I/O. */
export declare function fields(value: unknown, allowed: readonly string[]): Record<string, unknown>;
export declare function integer(n: unknown, min: number, max: number): number;
/** Only reviewed empty-payload read requests. No arbitrary opcode,payload,write,discovery,arm or power operation. */
export declare const openLifuReadQueries: Readonly<{
    transmitter: Readonly<{
        version: Readonly<{
            packetType: number;
            command: number;
            kind: "version";
            args: "module";
        }>;
        hardwareId: Readonly<{
            packetType: number;
            command: number;
            kind: "hardware-id";
            args: "module";
        }>;
        coreTemperature: Readonly<{
            packetType: number;
            command: number;
            kind: "temperature";
            args: "module";
        }>;
        ambientTemperature: Readonly<{
            packetType: number;
            command: number;
            kind: "temperature";
            args: "module";
        }>;
        trigger: Readonly<{
            packetType: number;
            command: number;
            kind: "trigger";
            args: "none";
        }>;
        moduleCount: Readonly<{
            packetType: number;
            command: number;
            kind: "module-count";
            args: "none";
        }>;
        legacyModuleCount: Readonly<{
            packetType: number;
            command: number;
            kind: "module-count";
            args: "none";
        }>;
        moduleMode: Readonly<{
            packetType: number;
            command: number;
            kind: "module-mode";
            args: "module";
        }>;
        delayProfile: Readonly<{
            packetType: number;
            command: number;
            kind: "delay-profile";
            args: "module";
        }>;
        patternProfile: Readonly<{
            packetType: number;
            command: number;
            kind: "pattern-profile";
            args: "module";
        }>;
        preset: Readonly<{
            packetType: number;
            command: number;
            kind: "transmitter-preset";
            args: "index";
        }>;
        presetCapacity: Readonly<{
            packetType: number;
            command: number;
            kind: "preset-capacity";
            args: "none";
        }>;
    }>;
    console: Readonly<{
        version: Readonly<{
            packetType: number;
            command: number;
            kind: "version";
            args: "module";
        }>;
        hardwareId: Readonly<{
            packetType: number;
            command: number;
            kind: "hardware-id";
            args: "module";
        }>;
        primaryTemperature: Readonly<{
            packetType: number;
            command: number;
            kind: "temperature";
            args: "none";
        }>;
        secondaryTemperature: Readonly<{
            packetType: number;
            command: number;
            kind: "temperature";
            args: "none";
        }>;
        voltage: Readonly<{
            packetType: number;
            command: number;
            kind: "voltage";
            args: "none";
        }>;
        fanSpeed: Readonly<{
            packetType: number;
            command: number;
            kind: "fan";
            args: "fan";
        }>;
        hvStatus: Readonly<{
            packetType: number;
            command: number;
            kind: "rail-state";
            args: "none";
        }>;
        rail12VStatus: Readonly<{
            packetType: number;
            command: number;
            kind: "rail-state";
            args: "none";
        }>;
        rgb: Readonly<{
            packetType: number;
            command: number;
            kind: "led-state";
            args: "none";
        }>;
        voltageMonitor: Readonly<{
            packetType: number;
            command: number;
            kind: "voltage-monitor";
            args: "none";
        }>;
        preset: Readonly<{
            packetType: number;
            command: number;
            kind: "console-preset";
            args: "index";
        }>;
    }>;
}>;
type Table = typeof openLifuReadQueries;
export type OpenLifuQueryName<C extends OpenLifuComponent> = keyof Table[C] & string;
type Descriptor<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> = Table[C][K];
type ArgsKind<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> = Descriptor<C, K> extends {
    args: infer A;
} ? A : never;
/** Module indices are native address bytes 0..255,not detected I2C IDs. Preset index is required (0..255).
 * Console fan defaults to0 and permits only0/1. Absent module defaults to0;there is no automatic all-module sweep. */
export type OpenLifuQueryArgs<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> = ArgsKind<C, K> extends "index" ? [options: {
    readonly index: number;
}] : ArgsKind<C, K> extends "module" ? [options?: {
    readonly module?: number;
}] : ArgsKind<C, K> extends "fan" ? [options?: {
    readonly fan?: 0 | 1;
}] : [];
type NarrowKind<O, K> = O extends {
    kind: infer Native;
} ? K extends Native ? O & {
    readonly kind: K;
} : never : never;
export type OpenLifuQueryObservation<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> = NarrowKind<OpenLifuObservation<C>, Descriptor<C, K> extends {
    kind: infer T;
} ? T : never> & (K extends `${infer S}Temperature` ? {
    readonly sensor: S;
} : K extends "hvStatus" ? {
    readonly rail: "hv";
} : K extends "rail12VStatus" ? {
    readonly rail: "12v";
} : unknown);
export declare function queryDescriptor(component: unknown, name: unknown): {
    readonly packetType: number;
    readonly command: number;
    readonly kind: string;
    readonly args: string;
};
/** Encode one reviewed native read query. Exact12 bytes,empty payload,CCITT-FALSE.
 * Packet ID1..65534 follows the selected SDK's counter range. No raw command escape hatch. */
export declare function encodeOpenLifuQuery<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>>(component: C, name: K, packetId: number, ...args: OpenLifuQueryArgs<C, K>): Uint8Array;
/** Suggested authorized USB-serial selection/configuration;not firmware or identity detection. */
export declare const openLifuSerialConfig: Readonly<{
    baudRate: 921600;
    dataBits: 8;
    stopBits: 1;
    parity: "none";
    flowControl: "none";
    usbVendorId: 1155;
    transmitterProductId: 22447;
    consoleProductId: 22432;
}>;
export {};
