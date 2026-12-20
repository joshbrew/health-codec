import type { BitalinoPort } from './client.js';
import { type SerialPortLike } from '../../transports/serial/byte-port.js';
export type BitalinoSerialPort = SerialPortLike;
/** BITalino's115200-baud boundary uses the shared exclusively owned serial lifecycle. */
export declare function openBitalinoSerialPort(native: BitalinoSerialPort, options?: {
    signal?: AbortSignal;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    clock?: () => number;
}): BitalinoPort;
