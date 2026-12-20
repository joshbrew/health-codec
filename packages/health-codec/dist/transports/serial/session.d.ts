import { type SerialPortHandle, type SerialPortInfo } from './options.js';
import { type SerialProfile } from './profile.js';
/** Port identifiers are not unique hardware IDs. Never guess when multiple approved ports match. */
export declare function matchSerialPort(ports: readonly SerialPortHandle[], info: SerialPortInfo): SerialPortHandle;
export interface SerialSessionRuntime {
    getPorts(): Promise<SerialPortHandle[]>;
    post(message: unknown, transfer?: ArrayBuffer[]): void;
    now?(): number;
}
/** Worker-owned acquisition. One retained input chunk, one partial frame, one output batch plus bounded transferred batches. */
export declare function createSerialSession(runtime: SerialSessionRuntime, profiles?: Readonly<Record<string, SerialProfile>>): {
    handle(message: any): void;
};
