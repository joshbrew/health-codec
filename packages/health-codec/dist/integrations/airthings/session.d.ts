import { type SourceIdentity } from '../../core/index.js';
import { type CommandGattChannel } from '../../transports/bluetooth/command-gatt.js';
import type { DeviceBluetooth, DeviceHandle } from '../../transports/bluetooth/types.js';
export interface AirthingsSessionOptions {
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly device?: DeviceHandle;
    readonly bluetooth?: DeviceBluetooth;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly operationTimeoutMs?: number;
    readonly minReadIntervalMs?: number;
    readonly expectedSerial?: string;
}
export interface AirthingsSession {
    readonly closed: boolean;
    readonly source: Readonly<SourceIdentity>;
    readonly signal: AbortSignal;
    clock(): number;
    pace(): Promise<void>;
    markRead(): void;
    transaction<T>(run: () => Promise<T>): Promise<T>;
    read(service: string, characteristic: string, maxBytes: number): Promise<Uint8Array>;
    information(field: 'model' | 'serial' | 'firmware' | 'hardware' | 'manufacturer'): Promise<{
        field: string;
        value: string;
        raw: Uint8Array;
    }>;
    /** Internal typed native request only;caller owns the transaction and assembler limits. */
    exchange<T>(command: Uint8Array, push: (bytes: Uint8Array) => T | null): Promise<T>;
    close(): Promise<{
        forced: boolean;
    }>;
}
/** Canonical Airthings owned GATT/session mechanics,shared by separate Wave/Atom entries. */
export declare function openAirthingsSession(o: AirthingsSessionOptions, selection: {
    readonly modelCode: string;
    readonly filterService?: string;
    readonly channels: readonly CommandGattChannel[];
    readonly services: readonly string[];
}): Promise<AirthingsSession>;
